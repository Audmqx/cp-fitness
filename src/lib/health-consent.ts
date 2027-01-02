// Version du texte de src/pages/athlete/HealthConsentPage.tsx, enregistrée avec chaque réponse.
// Si le texte change, changer aussi `HealthConsent::TEXT_VERSION` côté serveur (un test le vérifie).
export const HEALTH_CONSENT_VERSION = '2027-01-05-11'

export interface HealthConsent {
  status: 'pending' | 'granted' | 'refused'
  answeredAt: string | null
  /** Questionnaire de santé. Absent ou null : pas proposé. Jamais gardé sur l'appareil. */
  check?: HealthCheck | null
  checkedOn?: string | null
}

/** `todo` : à remplir ; `clear` : aucun oui ; `medical` : avis médical demandé ; `seen` : avis montré au coach. */
export type HealthCheck = 'todo' | 'clear' | 'medical' | 'seen'
