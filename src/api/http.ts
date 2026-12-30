import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL as string

// Token may live in localStorage ("rester connecté") or sessionStorage (session only).
export function getStoredToken(tokenKey: string): string | null {
  return localStorage.getItem(tokenKey) ?? sessionStorage.getItem(tokenKey)
}

export function setStoredToken(tokenKey: string, token: string, persist: boolean): void {
  if (persist) {
    localStorage.setItem(tokenKey, token)
  } else {
    sessionStorage.setItem(tokenKey, token)
  }
}

export function removeStoredToken(tokenKey: string): void {
  localStorage.removeItem(tokenKey)
  sessionStorage.removeItem(tokenKey)
}

export function createApi(tokenKey: string, onUnauthorized: () => void) {
  const instance = axios.create({ baseURL })

  instance.interceptors.request.use((config) => {
    const token = getStoredToken(tokenKey)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        removeStoredToken(tokenKey)
        onUnauthorized()
      }
      return Promise.reject(error)
    },
  )

  return instance
}

export const COACH_TOKEN_KEY = 'coach_token'
export const CLIENT_TOKEN_KEY = 'client_token'
/** Client à qui appartient la connexion : ses séances gardées sur l'appareil portent ce numéro. */
export const CLIENT_ID_KEY = 'client_id'
/** Réponse du client sur ses données de santé, gardée pour l'écran de fin de séance sans réseau. */
export const HEALTH_CONSENT_KEY = 'cp-health-consent'

/** Ne laisse sur l'appareil ni connexion, ni numéro de client, ni réponse santé. */
export function forgetClientSession(): void {
  removeStoredToken(CLIENT_TOKEN_KEY)
  removeStoredToken(CLIENT_ID_KEY)
  localStorage.removeItem(HEALTH_CONSENT_KEY)
}
