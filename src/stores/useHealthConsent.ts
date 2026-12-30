import { create } from 'zustand'
import { answerHealthConsent, fetchHealthConsent } from '@/api/clientApi'
import { forgetLocalPain } from '@/db/local'
import type { HealthConsent } from '@/lib/health-consent'

// Gardé sur l'appareil pour que l'écran de fin de séance reste juste sans réseau.
const STORAGE_KEY = 'cp-health-consent'

function readStored(): HealthConsent | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as HealthConsent | null
  } catch {
    return null
  }
}

interface HealthConsentState {
  /** `null` tant que la réponse n'est pas connue sur cet appareil. */
  consent: HealthConsent | null
  load: () => Promise<void>
  answer: (granted: boolean) => Promise<void>
  clear: () => void
}

export const useHealthConsent = create<HealthConsentState>((set) => {
  function save(consent: HealthConsent) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(consent))
    set({ consent })
  }

  return {
    consent: readStored(),
    async load() {
      save(await fetchHealthConsent())
    },
    async answer(granted) {
      save(await answerHealthConsent(granted))
      if (!granted) await forgetLocalPain()
    },
    clear() {
      localStorage.removeItem(STORAGE_KEY)
      set({ consent: null })
    },
  }
})
