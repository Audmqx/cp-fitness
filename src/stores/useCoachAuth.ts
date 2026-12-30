import { create } from 'zustand'
import { COACH_TOKEN_KEY } from '@/api/http'
import { coachLogin, coachLogout, fetchCoachMe, resetCoachPassword, type CoachProfile } from '@/api/coachApi'

interface CoachAuthState {
  token: string | null
  coach: CoachProfile | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  resetPassword: (resetToken: string, password: string) => Promise<void>
  logout: () => Promise<void>
  loadMe: () => Promise<void>
}

export const useCoachAuth = create<CoachAuthState>((set, get) => ({
  token: localStorage.getItem(COACH_TOKEN_KEY),
  coach: null,
  loading: false,
  async login(email, password) {
    set({ loading: true })
    try {
      const token = await coachLogin(email, password)
      localStorage.setItem(COACH_TOKEN_KEY, token)
      set({ token })
      await get().loadMe()
    } finally {
      set({ loading: false })
    }
  },
  async resetPassword(resetToken, password) {
    const token = await resetCoachPassword(resetToken, password)
    localStorage.setItem(COACH_TOKEN_KEY, token)
    set({ token, coach: null })
  },
  async logout() {
    try {
      await coachLogout()
    } finally {
      localStorage.removeItem(COACH_TOKEN_KEY)
      set({ token: null, coach: null })
    }
  },
  async loadMe() {
    const coach = await fetchCoachMe()
    set({ coach })
  },
}))
