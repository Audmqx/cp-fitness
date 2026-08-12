import { openDB, type DBSchema } from 'idb'
import type { ClientProgramView, WorkoutLogEntry } from '@/api/clientApi'

interface CachedProgram {
  key: 'current'
  data: ClientProgramView
  cachedAt: string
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
}

const dbPromise = openDB<WorkoutDBSchema>('workout-db', 1, {
  upgrade(db) {
    db.createObjectStore('program', { keyPath: 'key' })
    db.createObjectStore('outbox', { keyPath: 'clientUuid' })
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
