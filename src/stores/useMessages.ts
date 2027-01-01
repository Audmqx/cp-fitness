import { create } from 'zustand'
import { fetchMessages, markMessagesRead, type MessageThread } from '@/api/clientApi'
import { currentOwner } from '@/db/local'

interface MessagesState {
  /** `null` : pas encore lu. Jamais gardé sur l'appareil. */
  thread: MessageThread | null
  owner: string
  failed: boolean
  load: () => Promise<void>
  /** Le client vient de voir les réponses affichées. */
  markRead: () => Promise<void>
}

export const unreadReplies = (thread: MessageThread | null) => thread?.messages.filter((message) => message.fromCoach && !message.read).length ?? 0

export const useMessages = create<MessagesState>((set, get) => ({
  thread: null,
  owner: '',
  failed: false,
  async load() {
    const owner = currentOwner()
    // Un autre client vient de se connecter sur cet appareil : ne rien montrer du précédent.
    if (get().owner !== owner) set({ owner, thread: null, failed: false })
    try {
      const thread = await fetchMessages()
      if (owner === currentOwner()) set({ thread, failed: false })
    } catch {
      if (owner === currentOwner()) set({ failed: true })
    }
  },
  async markRead() {
    const { thread } = get()
    const last = thread?.messages.filter((message) => message.fromCoach && !message.read).at(-1)
    if (!thread || !last) return
    try {
      await markMessagesRead(last.id)
    } catch {
      return
    }
    set((state) => ({
      thread: state.thread && {
        ...state.thread,
        messages: state.thread.messages.map((message) => (message.fromCoach && message.id <= last.id ? { ...message, read: true } : message)),
      },
    }))
  },
}))
