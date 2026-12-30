import { create } from 'zustand'
import { CLIENT_ID_KEY, CLIENT_TOKEN_KEY, forgetClientSession, getStoredToken, noteExpiredSession, removeStoredToken, setStoredToken } from '@/api/http'
import { activateClient, clientLogin, clientLogout, resetClientPassword, type ClientSession } from '@/api/clientApi'
import { useHealthConsent } from '@/stores/useHealthConsent'

interface ClientAuthState {
  token: string | null
  loading: boolean
  activate: (inviteToken: string, password: string) => Promise<void>
  resetPassword: (resetToken: string, password: string) => Promise<void>
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>
  logout: () => Promise<void>
}

// Connexion coupée, ou ouverte avant l'ajout du numéro de client : il faut se reconnecter.
function currentToken(): string | null {
  if (!getStoredToken(CLIENT_ID_KEY) || !getStoredToken(CLIENT_TOKEN_KEY)) forgetClientSession()
  return getStoredToken(CLIENT_TOKEN_KEY)
}

export const useClientAuth = create<ClientAuthState>((set) => {
  async function openSession(getSession: () => Promise<ClientSession>, persist: boolean) {
    set({ loading: true })
    try {
      const { token, clientId } = await getSession()
      useHealthConsent.getState().clear()
      // Lien ouvert alors qu'un autre client était connecté : ses séances en attente lui laissent aussi 30 jours.
      noteExpiredSession()
      forgetClientSession()
      setStoredToken(CLIENT_ID_KEY, String(clientId), persist)
      setStoredToken(CLIENT_TOKEN_KEY, token, persist)
      set({ token })
    } finally {
      set({ loading: false })
    }
  }

  return {
    token: currentToken(),
    loading: false,
    activate: (inviteToken, password) => openSession(() => activateClient(inviteToken, password), true),
    resetPassword: (resetToken, password) => openSession(() => resetClientPassword(resetToken, password), true),
    login: (email, password, rememberMe) => openSession(() => clientLogin(email, password), rememberMe),
    async logout() {
      // Une réponse encore en route ne doit plus rien ranger au nom de ce client.
      removeStoredToken(CLIENT_ID_KEY)
      try {
        await clientLogout()
      } finally {
        forgetClientSession()
        useHealthConsent.getState().clear()
        set({ token: null })
      }
    },
  }
})
