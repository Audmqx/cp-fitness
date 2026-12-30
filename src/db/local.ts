import { deleteDB, openDB, type DBSchema } from 'idb'
import type { ClientProgramView, WorkoutLogEntry } from '@/api/clientApi'
import { CLIENT_ID_KEY, getStoredToken } from '@/api/http'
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
  sessionStartAt: number
}

export interface QueuedLog extends WorkoutLogEntry {
  owner: string
  /** Le serveur a refusé cette séance : elle reste ici et sera renvoyée, sans bloquer les autres. */
  refused?: boolean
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

const OTHER_CLIENT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

// L'ancienne base ne disait pas à quel client appartenaient les données.
void deleteDB('workout-db').catch(() => undefined)

const dbPromise = openDB<WorkoutDBSchema>('cp-seances', 1, {
  upgrade(db) {
    db.createObjectStore('program', { keyPath: 'key' })
    db.createObjectStore('outbox', { keyPath: 'clientUuid' })
    db.createObjectStore('progress', { keyPath: 'key' })
  },
})

export function currentOwner(): string {
  return getStoredToken(CLIENT_ID_KEY) ?? ''
}

export async function getCachedProgram(): Promise<ClientProgramView | null> {
  const db = await dbPromise
  const entry = await db.get('program', currentOwner())
  return entry?.data ?? null
}

export async function setCachedProgram(data: ClientProgramView, owner: string): Promise<void> {
  // Réponse arrivée après une déconnexion : ne rien remettre sur l'appareil.
  if (owner !== currentOwner()) return
  const db = await dbPromise
  await db.put('program', { key: owner, data, cachedAt: new Date().toISOString() })
}

export async function queueWorkoutLog(entry: WorkoutLogEntry): Promise<void> {
  const db = await dbPromise
  await db.put('outbox', { ...entry, owner: currentOwner() })
}

export async function getQueuedLogs(): Promise<QueuedLog[]> {
  const owner = currentOwner()
  const db = await dbPromise
  return (await db.getAll('outbox')).filter((log) => log.owner === owner)
}

export async function markLogRefused(log: QueuedLog): Promise<void> {
  const db = await dbPromise
  await db.put('outbox', { ...log, refused: true })
}

export async function removeQueuedLog(clientUuid: string): Promise<void> {
  const db = await dbPromise
  await db.delete('outbox', clientUuid)
}

export async function getSavedProgress(): Promise<SavedSessionProgress | null> {
  const db = await dbPromise
  const entry = await db.get('progress', currentOwner())
  return entry ?? null
}

export async function setSavedProgress(progress: SavedSessionProgress): Promise<void> {
  const db = await dbPromise
  await db.put('progress', { ...progress, key: currentOwner(), savedAt: new Date().toISOString() })
}

export async function clearSavedProgress(): Promise<void> {
  const db = await dbPromise
  await db.delete('progress', currentOwner())
}

/** À la déconnexion : efface ce qui appartient au client connecté. */
export async function clearLocalData(): Promise<void> {
  const owner = currentOwner()
  const logs = await getQueuedLogs()
  const db = await dbPromise
  await Promise.all([
    db.delete('program', owner),
    db.delete('progress', owner),
    ...logs.map((log) => db.delete('outbox', log.clientUuid)),
  ])
}

/**
 * Données laissées par un autre client dont la connexion a été coupée. Son programme se retélécharge : il est
 * effacé tout de suite. Ses séances pas encore envoyées l'attendent 30 jours.
 */
export async function clearOtherClientsData(): Promise<void> {
  const owner = currentOwner()
  const db = await dbPromise
  const tooOld = (date: string) => Date.now() - Date.parse(date) > OTHER_CLIENT_MAX_AGE_MS
  const [programs, progress, logs] = await Promise.all([db.getAllKeys('program'), db.getAll('progress'), db.getAll('outbox')])
  await Promise.all([
    ...programs.filter((key) => key !== owner).map((key) => db.delete('program', key)),
    ...progress.filter((item) => item.key !== owner && tooOld(item.savedAt)).map((item) => db.delete('progress', item.key)),
    ...logs.filter((log) => log.owner !== owner && tooOld(log.performedAt)).map((log) => db.delete('outbox', log.clientUuid)),
  ])
}
