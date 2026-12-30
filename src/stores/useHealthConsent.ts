import { create } from 'zustand'
import { answerHealthConsent, fetchHealthConsent } from '@/api/clientApi'
import { HEALTH_CONSENT_KEY } from '@/api/http'
import { forgetLocalHealth } from '@/db/local'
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
  async function save(consent: HealthConsent, answered = false) {
    // Refus donné ici ou, si l'appareil gardait un accord, depuis un autre appareil.
    const justRefused = answered || (consent.status === 'refused' && readStored()?.status === 'granted')
    localStorage.setItem(HEALTH_CONSENT_KEY, JSON.stringify(consent))
    set({ consent })
    if (consent.status !== 'granted') await forgetLocalHealth({ texts: justRefused })
  }

  return {
    consent: readStored(),
    async load() {
      await save(await fetchHealthConsent())
    },
    async answer(granted) {
      await save(await answerHealthConsent(granted), true)
    },
    clear() {
      localStorage.removeItem(HEALTH_CONSENT_KEY)
      set({ consent: null })
    },
  }
})
