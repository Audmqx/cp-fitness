import { useEffect } from 'react'
import { syncWorkoutLogs } from '@/api/clientApi'
import { currentOwner, getQueuedLogs, markLogRefused, removeQueuedLog } from '@/db/local'
import { sendLogs } from '@/lib/local-data'

const RETRY_INTERVAL_MS = 30_000

export async function syncNow(): Promise<void> {
  if (!navigator.onLine) return
  await sendLogs({
    logs: await getQueuedLogs(),
    currentOwner,
    send: (entry) => syncWorkoutLogs([entry]),
    remove: removeQueuedLog,
    markRefused: markLogRefused,
  })
}

/** Envoie les séances en attente à l'ouverture, au retour du réseau, puis toutes les 30 secondes. */
export function useOfflineSync() {
  useEffect(() => {
    const sync = () => void syncNow()
    sync()
    window.addEventListener('online', sync)
    const interval = setInterval(sync, RETRY_INTERVAL_MS)
    return () => {
      window.removeEventListener('online', sync)
      clearInterval(interval)
    }
  }, [])
}
