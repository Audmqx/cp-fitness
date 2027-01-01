import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { currentOwner } from '@/db/local'
import type { NewMessage } from '@/lib/messages'

export interface QueuedMessage extends NewMessage {
  /** Numéro du client qui a écrit. */
  owner: string
  /** Le serveur a refusé ce message. */
  refused?: boolean
}

interface MessageDBSchema extends DBSchema {
  outbox: { key: string; value: QueuedMessage }
}

/** Émis quand un message entre dans la file ou en sort. */
export const MESSAGES_CHANGE = 'cp-messages-change'

// Base à part : agrandir celle des séances resterait bloqué tant qu'un ancien onglet du site est ouvert.
const DB_NAME = 'cp-messages'
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000
let dbPromise: Promise<IDBPDatabase<MessageDBSchema>> | undefined

function openMessages() {
  dbPromise ??= openDB<MessageDBSchema>(DB_NAME, 1, {
    upgrade: (db) => void db.createObjectStore('outbox', { keyPath: 'clientUuid' }),
  })
  return dbPromise
}

const notify = () => window.dispatchEvent(new Event(MESSAGES_CHANGE))

export async function queueMessage(message: NewMessage, owner: string): Promise<void> {
  await (await openMessages()).put('outbox', { ...message, owner })
  notify()
}

export async function getQueuedMessages(owner = currentOwner()): Promise<QueuedMessage[]> {
  const all = await (await openMessages()).getAll('outbox')
  return all.filter((message) => message.owner === owner).sort((a, b) => (a.writtenAt < b.writtenAt ? -1 : 1))
}

export async function removeQueuedMessage(clientUuid: string): Promise<void> {
  await (await openMessages()).delete('outbox', clientUuid)
  notify()
}

export async function markMessageRefused(message: QueuedMessage): Promise<void> {
  await (await openMessages()).put('outbox', { ...message, refused: true })
  notify()
}

/** À la déconnexion, et dès que l'accord santé manque : un message a pu parler de santé. */
export async function clearQueuedMessages(owner: string): Promise<void> {
  const waiting = await getQueuedMessages(owner)
  const db = await openMessages()
  await Promise.all(waiting.map((message) => db.delete('outbox', message.clientUuid)))
  if (waiting.length > 0) notify()
}

/** Messages d'un autre client, ou de plus de 30 jours. Ne crée pas la base chez un simple visiteur. */
export async function removeExpiredMessages(): Promise<void> {
  const existing = await indexedDB.databases?.()
  if (existing && !existing.some((database) => database.name === DB_NAME)) return
  const db = await openMessages()
  const expired = (await db.getAll('outbox')).filter((message) => Date.now() - Date.parse(message.writtenAt) > MAX_AGE_MS)
  await Promise.all(expired.map((message) => db.delete('outbox', message.clientUuid)))
}
