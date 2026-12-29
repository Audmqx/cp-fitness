import { create } from 'zustand'
import { CLIENT_TOKEN_KEY, getStoredToken, removeStoredToken, setStoredToken } from '@/api/http'
import { activateClient, clientLogin, clientLogout } from '@/api/clientApi'
import { useHealthConsent } from '@/stores/useHealthConsent'

interface ClientAuthState {
  token: string | null
  loading: boolean
  activate: (inviteToken: string, password: string) => Promise<void>
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>
  logout: () => Promise<void>
}

export const useClientAuth = create<ClientAuthState>((set) => ({
  token: getStoredToken(CLIENT_TOKEN_KEY),
  loading: false,
  async activate(inviteToken, password) {
    set({ loading: true })
    try {
      const token = await activateClient(inviteToken, password)
      useHealthConsent.getState().clear()
      setStoredToken(CLIENT_TOKEN_KEY, token, true)
      set({ token })
    } finally {
      set({ loading: false })
    }
  },
  async login(email, password, rememberMe) {
    set({ loading: true })
    try {
      const token = await clientLogin(email, password)
      useHealthConsent.getState().clear()
      setStoredToken(CLIENT_TOKEN_KEY, token, rememberMe)
      set({ token })
    } finally {
      set({ loading: false })
    }
  },
  async logout() {
    try {
      await clientLogout()
    } finally {
      removeStoredToken(CLIENT_TOKEN_KEY)
      useHealthConsent.getState().clear()
      set({ token: null })
    }
  },
}))
