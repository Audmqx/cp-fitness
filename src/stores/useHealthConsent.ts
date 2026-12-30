import { create } from 'zustand'
import { answerHealthConsent, fetchHealthConsent } from '@/api/clientApi'
import { HEALTH_CONSENT_KEY } from '@/api/http'
import { forgetLocalPain } from '@/db/local'
import type { HealthConsent } from '@/lib/health-consent'

function readStored(): HealthConsent | null {
  try {
    return JSON.parse(localStorage.getItem(HEALTH_CONSENT_KEY) ?? 'null') as HealthConsent | null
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
  async function save(consent: HealthConsent) {
    localStorage.setItem(HEALTH_CONSENT_KEY, JSON.stringify(consent))
    set({ consent })
    // Accord absent ou retiré, même depuis un autre appareil.
    if (consent.status !== 'granted') await forgetLocalPain()
  }

  return {
    consent: readStored(),
    async load() {
      await save(await fetchHealthConsent())
    },
    async answer(granted) {
      await save(await answerHealthConsent(granted))
    },
    clear() {
      localStorage.removeItem(HEALTH_CONSENT_KEY)
      set({ consent: null })
    },
  }
})
