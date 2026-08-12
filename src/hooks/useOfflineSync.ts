import { useCallback, useEffect, useState } from 'react'
import { syncWorkoutLogs } from '@/api/clientApi'
import { getQueuedLogs, removeQueuedLog } from '@/db/local'

const RETRY_INTERVAL_MS = 30_000

export function useOfflineSync() {
  const [pendingCount, setPendingCount] = useState(0)

  const syncNow = useCallback(async () => {
    if (!navigator.onLine) {
      setPendingCount((await getQueuedLogs()).length)
      return
    }
    const logs = await getQueuedLogs()
    if (logs.length > 0) {
      try {
        const results = await syncWorkoutLogs(logs)
        for (const result of results) {
          if (result.status === 'created' || result.status === 'duplicate') {
            await removeQueuedLog(result.clientUuid)
          }
        }
      } catch {
        // stays queued, retried later
      }
    }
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
