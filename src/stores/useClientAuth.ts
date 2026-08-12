import { create } from 'zustand'
import { CLIENT_TOKEN_KEY } from '@/api/http'
import { activateClient, clientLogin, clientLogout } from '@/api/clientApi'

interface ClientAuthState {
  token: string | null
  loading: boolean
  activate: (inviteToken: string, password: string) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const useClientAuth = create<ClientAuthState>((set) => ({
  token: localStorage.getItem(CLIENT_TOKEN_KEY),
  loading: false,
  async activate(inviteToken, password) {
    set({ loading: true })
    try {
      const token = await activateClient(inviteToken, password)
      localStorage.setItem(CLIENT_TOKEN_KEY, token)
      set({ token })
    } finally {
      set({ loading: false })
    }
  },
  async login(email, password) {
    set({ loading: true })
    try {
      const token = await clientLogin(email, password)
      localStorage.setItem(CLIENT_TOKEN_KEY, token)
      set({ token })
    } finally {
      set({ loading: false })
    }
  },
  async logout() {
    try {
      await clientLogout()
    } finally {
      localStorage.removeItem(CLIENT_TOKEN_KEY)
      set({ token: null })
    }
  },
}))
