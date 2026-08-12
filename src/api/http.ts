import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL as string

export function createApi(tokenKey: string, onUnauthorized: () => void) {
  const instance = axios.create({ baseURL })

  instance.interceptors.request.use((config) => {
    const token = localStorage.getItem(tokenKey)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        localStorage.removeItem(tokenKey)
        onUnauthorized()
      }
      return Promise.reject(error)
    },
  )

  return instance
}

export const COACH_TOKEN_KEY = 'coach_token'
export const CLIENT_TOKEN_KEY = 'client_token'
