import type { WorkoutLogEntry } from '@/api/clientApi'

export interface QueuedLog extends WorkoutLogEntry {
  /** Numéro du client qui a fait la séance. */
  owner: string
  /** Le serveur a refusé cette séance : elle reste ici et sera renvoyée, sans bloquer les autres. */
  refused?: boolean
}

interface SendDeps {
  logs: QueuedLog[]
  currentOwner: () => string
  send: (entry: WorkoutLogEntry) => Promise<unknown>
  remove: (clientUuid: string) => Promise<unknown>
  markRefused: (log: QueuedLog) => Promise<unknown>
}

/** Envoie les séances une par une : une séance refusée par le serveur ne bloque pas les autres. */
export async function sendLogs({ logs, currentOwner, send, remove, markRefused }: SendDeps): Promise<void> {
  for (const log of logs) {
    // Le client a pu changer pendant l'envoi : ne jamais envoyer ses séances avec la connexion d'un autre.
    if (log.owner !== currentOwner()) return
    const { owner, refused, ...entry } = log
    try {
      await send(entry)
    } catch (error) {
      const status = (error as { response?: { status?: number } }).response?.status
      if (status === 422) {
        if (!refused && owner === currentOwner()) await markRefused(log)
      } else if (status === undefined || status === 401 || status === 429) {
        // Pas de réseau, connexion coupée ou trop de demandes : inutile d'essayer les suivantes maintenant.
        return
      }
      continue
    }
    await remove(log.clientUuid)
  }
}

const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

interface StoredData {
  programs: { key: string; cachedAt: string }[]
  progress: { key: string; savedAt: string }[]
  logs: { clientUuid: string; owner: string; performedAt: string }[]
}

/**
 * Ce qui doit quitter l'appareil : tout ce qui a plus de 30 jours, sauf les séances que le client connecté n'a pas
 * encore pu envoyer. Après une coupure par le serveur (`cuts` : numéro du client → date), elles l'attendent 30 jours. Le programme d'un autre client se retélécharge : il part dès que quelqu'un d'autre se connecte.
 */
export function findExpired({ programs, progress, logs }: StoredData, owner: string, now: number, cuts: Record<string, number> = {}) {
  const tooOld = (date: string) => now - Date.parse(date) > MAX_AGE_MS
  // Une coupure plus ancienne, ou suivie d'une reconnexion, ne compte plus.
  const waiting = Object.fromEntries(Object.entries(cuts).filter(([id, at]) => id !== owner && now - at <= MAX_AGE_MS))
  return {
    cuts: waiting,
    programs: programs.filter((item) => tooOld(item.cachedAt) || (owner !== '' && item.key !== owner)).map((item) => item.key),
    progress: progress.filter((item) => tooOld(item.savedAt)).map((item) => item.key),
    logs: logs.filter((log) => log.owner !== owner && !(log.owner in waiting) && tooOld(log.performedAt)).map((log) => log.clientUuid),
  }
}

interface StoredHealth {
  measureLog?: unknown
  nutrition?: { macros: unknown; exampleDayNeeds?: unknown }
}

/** Programme gardé hors connexion, sans les mesures ni les cibles de la journée type ; sans les calories ni la journée type si `macrosToo` (refus). */
export function withoutMeasures<T extends StoredHealth>(program: T, macrosToo: boolean): T {
  const { nutrition } = program
  return {
    ...program,
    measureLog: null,
    ...(nutrition ? { nutrition: { ...nutrition, exampleDayNeeds: null, ...(macrosToo ? { macros: null, exampleDay: null } : {}) } } : {}),
  }
}
