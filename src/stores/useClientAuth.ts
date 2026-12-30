import { create } from 'zustand'
import { CLIENT_TOKEN_KEY, getStoredToken, removeStoredToken, setStoredToken } from '@/api/http'
import { activateClient, clientLogin, clientLogout, resetClientPassword } from '@/api/clientApi'
import { useHealthConsent } from '@/stores/useHealthConsent'

interface ClientAuthState {
  token: string | null
  loading: boolean
  activate: (inviteToken: string, password: string) => Promise<void>
  resetPassword: (resetToken: string, password: string) => Promise<void>
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>
  logout: () => Promise<void>
}

export const useClientAuth = create<ClientAuthState>((set) => {
  async function openSession(getToken: () => Promise<string>, persist: boolean) {
    set({ loading: true })
    try {
      const token = await getToken()
      useHealthConsent.getState().clear()
      removeStoredToken(CLIENT_TOKEN_KEY)
      setStoredToken(CLIENT_TOKEN_KEY, token, persist)
      set({ token })
    } finally {
      set({ loading: false })
    }
  }

  return {
    token: getStoredToken(CLIENT_TOKEN_KEY),
    loading: false,
    activate: (inviteToken, password) => openSession(() => activateClient(inviteToken, password), true),
    resetPassword: (resetToken, password) => openSession(() => resetClientPassword(resetToken, password), true),
    login: (email, password, rememberMe) => openSession(() => clientLogin(email, password), rememberMe),
    async logout() {
      try {
        await clientLogout()
      } finally {
        removeStoredToken(CLIENT_TOKEN_KEY)
        useHealthConsent.getState().clear()
        set({ token: null })
      }
    },
  }
})
