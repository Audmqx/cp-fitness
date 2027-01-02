import { create } from 'zustand'
import { answerHealthConsent, fetchHealthConsent, sendHealthCheck } from '@/api/clientApi'
import { DRAFTS_KEY, HEALTH_CONSENT_KEY } from '@/api/http'
import { currentOwner, forgetLocalHealth } from '@/db/local'
import { clearQueuedMessages } from '@/db/messages'
import { useMessages } from '@/stores/useMessages'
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
  sendCheck: (result: 'clear' | 'medical') => Promise<void>
  clear: () => void
}

export const useHealthConsent = create<HealthConsentState>((set) => {
  async function save(consent: HealthConsent, answered = false) {
    // Refus donné ici, ou depuis un autre appareil si celui-ci gardait une autre réponse.
    const previous = readStored()?.status
    const justRefused = answered || (consent.status === 'refused' && previous !== undefined && previous !== 'refused')
    // Le résultat du questionnaire reste en mémoire : rien sur la santé n'est gardé sur l'appareil.
    localStorage.setItem(HEALTH_CONSENT_KEY, JSON.stringify({ status: consent.status, answeredAt: consent.answeredAt }))
    set({ consent })
    if (consent.status !== 'granted') {
      await forgetLocalHealth({ texts: justRefused })
      await clearQueuedMessages(currentOwner())
      sessionStorage.removeItem(DRAFTS_KEY)
      useMessages.setState({ thread: null })
    }
  }

  return {
    consent: readStored(),
    async load() {
      await save(await fetchHealthConsent())
    },
    async answer(granted) {
      await save(await answerHealthConsent(granted), true)
    },
    async sendCheck(result) {
      await save(await sendHealthCheck(result))
    },
    clear() {
      localStorage.removeItem(HEALTH_CONSENT_KEY)
      set({ consent: null })
    },
  }
})
