import { deleteDB, openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { ClientProgramView, WorkoutLogEntry } from '@/api/clientApi'
import { CLIENT_ID_KEY, getExpiredSessions, getStoredToken, saveExpiredSessions } from '@/api/http'
import { findExpired, type QueuedLog } from '@/lib/local-data'
import { latestPerformed, type PerformedSession } from '@/lib/today'
import type { SetDraft, SetSlot } from '@/lib/workout'

// Tout est rangé par client : un même appareil peut servir à plusieurs personnes, et une connexion peut être
// coupée sans passer par « Se déconnecter ».

interface CachedProgram {
  key: string
  data: ClientProgramView
  cachedAt: string
}

export interface SavedSessionProgress {
  sessionId: string
  pageIndex: number
  slots: Record<string, SetSlot[]>
  drafts: Record<string, SetDraft>
  /** `summary` : les séries sont finies, le bilan reste à envoyer. */
  phase: 'active' | 'summary'
  /** Heure de la dernière série puis de la fin de séance, pour que la durée reste juste si le bilan est envoyé plus tard. */
  endedAt: number | null
  summary: SessionSummary
  sessionStartAt: number
}

export interface SessionSummary {
  rating: number | null
  /** null : pas encore répondu. */
  painPresent: boolean | null
  painZone: string
  comment: string
}

interface WorkoutDBSchema extends DBSchema {
  program: {
    key: string
    value: CachedProgram
  }
  outbox: {
    key: string
    value: QueuedLog
  }
  progress: {
    key: string
    value: SavedSessionProgress & { key: string; savedAt: string }
  }
}

/** Émis quand la liste des séances en attente change. */
export const OUTBOX_CHANGE = 'cp-outbox-change'

// L'ancienne base ne disait pas à quel client appartenaient les données.
void deleteDB('workout-db').catch(() => undefined)

const DB_NAME = 'cp-seances'
let dbPromise: Promise<IDBPDatabase<WorkoutDBSchema>> | undefined

function openLocal() {
  dbPromise ??= openDB<WorkoutDBSchema>(DB_NAME, 1, {
    upgrade(db) {
      db.createObjectStore('program', { keyPath: 'key' })
      db.createObjectStore('outbox', { keyPath: 'clientUuid' })
      db.createObjectStore('progress', { keyPath: 'key' })
    },
  })
  return dbPromise
}

export function currentOwner(): string {
  return getStoredToken(CLIENT_ID_KEY) ?? ''
}

export async function getCachedProgram(): Promise<ClientProgramView | null> {
  const db = await openLocal()
  const entry = await db.get('program', currentOwner())
  return entry?.data ?? null
}

export async function setCachedProgram(data: ClientProgramView, owner: string): Promise<void> {
  // Réponse arrivée après une déconnexion : ne rien remettre sur l'appareil.
  if (owner !== currentOwner()) return
  const tx = (await openLocal()).transaction('program', 'readwrite')
  // Réponse préparée avant l'envoi d'une séance : garder la séance que cet appareil sait déjà faite.
  const known = (await tx.store.get(owner))?.data.recentSessions ?? []
  const recentSessions = latestPerformed(known, data.recentSessions ?? [])
  await tx.store.put({ key: owner, data: { ...data, recentSessions }, cachedAt: new Date().toISOString() })
  await tx.done
}

// Le propriétaire est donné par la page, qui l'a lu à son ouverture : un autre client peut s'être connecté depuis
// dans un second onglet.

// En mémoire seulement : résumé de la séance qui vient d'être finie, si le serveur ne répond plus après l'envoi.
let lastFinished: QueuedLog | null = null

export function getLastFinished(): QueuedLog | null {
  return lastFinished?.owner === currentOwner() ? lastFinished : null
}

export async function queueWorkoutLog(entry: WorkoutLogEntry, owner: string): Promise<void> {
  const db = await openLocal()
  lastFinished = { ...entry, owner }
  await db.put('outbox', lastFinished)
  window.dispatchEvent(new Event(OUTBOX_CHANGE))
}

export async function getQueuedLogs(owner = currentOwner()): Promise<QueuedLog[]> {
  const db = await openLocal()
  return (await db.getAll('outbox')).filter((log) => log.owner === owner)
}

export async function markLogRefused(log: QueuedLog): Promise<void> {
  const db = await openLocal()
  await db.put('outbox', { ...log, refused: true })
  window.dispatchEvent(new Event(OUTBOX_CHANGE))
}

// En mémoire seulement : séances parties depuis l'ouverture, absentes du programme téléchargé juste avant leur envoi.
const sentLogs: (PerformedSession & { owner: string })[] = []

export function getSentLogs(): PerformedSession[] {
  return sentLogs.filter((log) => log.owner === currentOwner())
}

/** Séance reçue par le serveur : elle quitte la file et rejoint les séances faites du programme gardé. */
export async function removeQueuedLog(clientUuid: string): Promise<void> {
  const db = await openLocal()
  const tx = db.transaction(['outbox', 'program'], 'readwrite')
  const log = await tx.objectStore('outbox').get(clientUuid)
  if (log) {
    const sent = { sessionLabel: log.sessionLabel, performedAt: log.performedAt }
    sentLogs.push({ ...sent, owner: log.owner })
    const entry = await tx.objectStore('program').get(log.owner)
    if (entry) {
      const recentSessions = latestPerformed(entry.data.recentSessions ?? [], [sent])
      await tx.objectStore('program').put({ ...entry, data: { ...entry.data, recentSessions } })
    }
  }
  await tx.objectStore('outbox').delete(clientUuid)
  await tx.done
  window.dispatchEvent(new Event(OUTBOX_CHANGE))
}

export async function getSavedProgress(owner = currentOwner()): Promise<SavedSessionProgress | null> {
  const db = await openLocal()
  return (await db.get('progress', owner)) ?? null
}

export async function setSavedProgress(progress: SavedSessionProgress, owner: string): Promise<void> {
  const db = await openLocal()
  await db.put('progress', { ...progress, key: owner, savedAt: new Date().toISOString() })
}

export async function clearSavedProgress(owner: string): Promise<void> {
  const db = await openLocal()
  await db.delete('progress', owner)
}

/** Mesures et, au moment du refus, calories calculées avec le poids et notes des séries : elles partent aussi du programme gardé hors connexion. */
async function forgetLocalMeasures(owner: string, refusing: boolean): Promise<void> {
  const db = await openLocal()
  const entry = await db.get('program', owner)
  if (!entry) return
  const { nutrition, lastPerformances } = entry.data
  await db.put('program', {
    ...entry,
    data: {
      ...entry.data,
      measureLog: null,
      ...(refusing && nutrition ? { nutrition: { ...nutrition, macros: null } } : {}),
      ...(refusing && lastPerformances
        ? { lastPerformances: lastPerformances.map((item) => ({ ...item, sets: withoutNotes(item.sets) })) }
        : {}),
    },
  })
}

const withoutNotes = <T extends { note: string | null } | null>(sets: T[]): T[] => sets.map((set) => (set ? { ...set, note: '' } : set))

/**
 * Sans accord santé, la douleur notée mais pas encore envoyée ne reste pas sur l'appareil. Au moment du refus
 * (`texts`), les commentaires et les notes partent aussi : ils ont pu parler de santé.
 */
export async function forgetLocalHealth({ texts }: { texts: boolean }): Promise<void> {
  const owner = currentOwner()
  const db = await openLocal()
  await forgetLocalMeasures(owner, texts)
  const progress = await db.get('progress', owner)
  if (progress) {
    await db.put('progress', {
      ...progress,
      summary: { ...progress.summary, painPresent: null, painZone: '', ...(texts ? { comment: '' } : {}) },
      ...(texts
        ? {
            slots: mapValues(progress.slots, withoutNotes),
            drafts: mapValues(progress.drafts, (draft) => ({ ...draft, note: '' })),
          }
        : {}),
    })
  }
  for (const log of await getQueuedLogs(owner)) {
    await db.put('outbox', {
      ...log,
      painPresent: false,
      painZone: null,
      ...(texts ? { comment: null, sets: mapValues(log.sets, withoutNotes) } : {}),
    })
  }
}

function mapValues<T, R>(record: Record<string, T>, change: (value: T) => R): Record<string, R> {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [key, change(value)]))
}

/** À la déconnexion : efface ce qui appartient au client. */
export async function clearLocalData(owner: string): Promise<void> {
  const logs = await getQueuedLogs(owner)
  const db = await openLocal()
  await Promise.all([
    db.delete('program', owner),
    db.delete('progress', owner),
    ...logs.map((log) => db.delete('outbox', log.clientUuid)),
  ])
}

/** Ménage à chaque ouverture du site, connecté ou non : voir `findExpired`. */
export async function removeExpiredData(): Promise<void> {
  // Ne pas créer la base chez un simple visiteur du site.
  const existing = await indexedDB.databases?.()
  if (existing && !existing.some((database) => database.name === DB_NAME)) return
  const db = await openLocal()
  const [programs, progress, logs] = await Promise.all([db.getAll('program'), db.getAll('progress'), db.getAll('outbox')])
  const expired = findExpired({ programs, progress, logs }, currentOwner(), Date.now(), getExpiredSessions())
  saveExpiredSessions(expired.cuts)
  await Promise.all([
    ...expired.programs.map((key) => db.delete('program', key)),
    ...expired.progress.map((key) => db.delete('progress', key)),
    ...expired.logs.map((id) => db.delete('outbox', id)),
  ])
}
