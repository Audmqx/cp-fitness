import { openDB, type DBSchema } from 'idb'
import type { ClientProgramView, WorkoutLogEntry } from '@/api/clientApi'

interface CachedProgram {
  key: 'current'
  data: ClientProgramView
  cachedAt: string
}

export interface SavedSessionProgress {
  key: 'current'
  sessionId: string
  pageIndex: number
  slots: Record<string, ({ load: string; reps: string; note: string } | null)[]>
  sessionStartAt: number
  savedAt: string
}

interface WorkoutDBSchema extends DBSchema {
  program: {
    key: string
    value: CachedProgram
  }
  outbox: {
    key: string
    value: WorkoutLogEntry
  }
  progress: {
    key: string
    value: SavedSessionProgress
  }
}

const dbPromise = openDB<WorkoutDBSchema>('workout-db', 2, {
  upgrade(db, oldVersion) {
    if (oldVersion < 1) {
      db.createObjectStore('program', { keyPath: 'key' })
      db.createObjectStore('outbox', { keyPath: 'clientUuid' })
    }
    if (oldVersion < 2) {
      db.createObjectStore('progress', { keyPath: 'key' })
    }
  },
})

export async function getCachedProgram(): Promise<ClientProgramView | null> {
  const db = await dbPromise
  const entry = await db.get('program', 'current')
  return entry?.data ?? null
}

export async function setCachedProgram(data: ClientProgramView): Promise<void> {
  const db = await dbPromise
  await db.put('program', { key: 'current', data, cachedAt: new Date().toISOString() })
}

export async function queueWorkoutLog(entry: WorkoutLogEntry): Promise<void> {
  const db = await dbPromise
  await db.put('outbox', entry)
}

export async function getQueuedLogs(): Promise<WorkoutLogEntry[]> {
  const db = await dbPromise
  return db.getAll('outbox')
}

export async function removeQueuedLog(clientUuid: string): Promise<void> {
  const db = await dbPromise
  await db.delete('outbox', clientUuid)
}

export async function getSavedProgress(): Promise<SavedSessionProgress | null> {
  const db = await dbPromise
  const entry = await db.get('progress', 'current')
  return entry ?? null
}

export async function setSavedProgress(progress: Omit<SavedSessionProgress, 'key' | 'savedAt'>): Promise<void> {
  const db = await dbPromise
  await db.put('progress', { key: 'current', savedAt: new Date().toISOString(), ...progress })
}

/** Efface tout ce qui appartient au client : l'appareil peut servir ensuite à un autre. */
export async function clearLocalData(): Promise<void> {
  const db = await dbPromise
  await Promise.all([db.clear('program'), db.clear('outbox'), db.clear('progress')])
}

export async function clearSavedProgress(): Promise<void> {
  const db = await dbPromise
  await db.delete('progress', 'current')
}
