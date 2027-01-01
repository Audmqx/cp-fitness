import { useCallback, useEffect, useState } from 'react'
import { fetchClientWorkoutLogs, fetchThread, type WorkoutLog } from '@/api/coachApi'
import type { Message } from '@/lib/messages'

interface ClientHistory {
  logs: WorkoutLog[]
  messages: Message[]
}

/** Séances des dernières semaines (60 au plus) et messages du client, pour les écrans de suivi du coach. */
export function useClientHistory(clientId: number) {
  const [history, setHistory] = useState<ClientHistory | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      const [first, thread] = await Promise.all([fetchClientWorkoutLogs(clientId), fetchThread(clientId)])
      const others = await Promise.all([2, 3].filter((page) => page <= first.last_page).map((page) => fetchClientWorkoutLogs(clientId, page)))
      setHistory({ logs: [first, ...others].flatMap((page) => page.data), messages: thread.messages })
    } catch {
      setFailed(true)
    }
  }, [clientId])

  useEffect(() => {
    void load()
  }, [load])

  return { history, failed, reload: load }
}
