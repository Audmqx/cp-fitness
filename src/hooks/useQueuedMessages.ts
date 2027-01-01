import { useEffect, useState } from 'react'
import { getQueuedMessages, MESSAGES_CHANGE, type QueuedMessage } from '@/db/messages'

/** Messages du client pas encore reçus par le serveur. */
export function useQueuedMessages(): QueuedMessage[] {
  const [messages, setMessages] = useState<QueuedMessage[]>([])

  useEffect(() => {
    const refresh = () => void getQueuedMessages().then(setMessages, () => undefined)
    refresh()
    window.addEventListener(MESSAGES_CHANGE, refresh)
    return () => window.removeEventListener(MESSAGES_CHANGE, refresh)
  }, [])

  return messages
}
