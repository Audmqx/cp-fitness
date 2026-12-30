import { useEffect, useState } from 'react'
import { getQueuedLogs, OUTBOX_CHANGE } from '@/db/local'
import type { QueuedLog } from '@/lib/local-data'

/** Séances pas encore reçues par le serveur, tenues à jour pendant les envois. `null` avant la première lecture. */
export function useQueuedLogs(): QueuedLog[] | null {
  const [logs, setLogs] = useState<QueuedLog[] | null>(null)

  useEffect(() => {
    const refresh = () => void getQueuedLogs().then(setLogs)
    refresh()
    window.addEventListener(OUTBOX_CHANGE, refresh)
    return () => window.removeEventListener(OUTBOX_CHANGE, refresh)
  }, [])

  return logs
}
