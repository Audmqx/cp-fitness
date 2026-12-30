import { useEffect } from 'react'
import { syncWorkoutLogs } from '@/api/clientApi'
import { currentOwner, getQueuedLogs, markLogRefused, removeQueuedLog } from '@/db/local'
import { sendLogs } from '@/lib/local-data'

const RETRY_INTERVAL_MS = 30_000

interface SyncOptions {
  /** Une séance refusée n'est retentée qu'à l'ouverture, au retour du réseau et avant une déconnexion. */
  retryRefused?: boolean
}

export async function syncNow({ retryRefused = false }: SyncOptions = {}): Promise<void> {
  if (!navigator.onLine) return
  await sendLogs({
    logs: (await getQueuedLogs()).filter((log) => retryRefused || !log.refused),
    currentOwner,
    send: (entry) => syncWorkoutLogs([entry]),
    remove: removeQueuedLog,
    markRefused: markLogRefused,
  })
}

/** Envoie les séances en attente à l'ouverture, au retour du réseau, puis toutes les 30 secondes. */
export function useOfflineSync() {
  useEffect(() => {
    const sync = () => void syncNow({ retryRefused: true })
    sync()
    window.addEventListener('online', sync)
    const interval = setInterval(() => void syncNow(), RETRY_INTERVAL_MS)
    return () => {
      window.removeEventListener('online', sync)
      clearInterval(interval)
    }
  }, [])
}
