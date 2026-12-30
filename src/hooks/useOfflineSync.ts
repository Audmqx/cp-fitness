import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { syncWorkoutLogs } from '@/api/clientApi'
import { currentOwner, getQueuedLogs, markLogRefused, removeQueuedLog } from '@/db/local'

const RETRY_INTERVAL_MS = 30_000

/** Envoie les séances une par une : une séance refusée par le serveur ne bloque pas les autres. */
async function sendQueuedLogs() {
  for (const log of await getQueuedLogs()) {
    // Le client a pu changer pendant l'envoi : ne jamais envoyer ses séances avec la connexion d'un autre.
    if (log.owner !== currentOwner()) return
    const { owner: _owner, refused: _refused, ...entry } = log
    try {
      await syncWorkoutLogs([entry])
      await removeQueuedLog(log.clientUuid)
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined
      if (status === 422 && log.owner === currentOwner()) await markLogRefused(log)
      // Pas de réseau, connexion coupée ou trop de demandes : inutile d'essayer les suivantes maintenant.
      else if (status === undefined || status === 401 || status === 429) return
    }
  }
}

export function useOfflineSync() {
  const [pendingCount, setPendingCount] = useState(0)

  const syncNow = useCallback(async () => {
    if (navigator.onLine) await sendQueuedLogs()
    setPendingCount((await getQueuedLogs()).length)
  }, [])

  useEffect(() => {
    void syncNow()
    window.addEventListener('online', syncNow)
    const interval = setInterval(() => {
      if (navigator.onLine) {
        void syncNow()
      }
    }, RETRY_INTERVAL_MS)
    return () => {
      window.removeEventListener('online', syncNow)
      clearInterval(interval)
    }
  }, [syncNow])

  return { pendingCount, syncNow }
}
