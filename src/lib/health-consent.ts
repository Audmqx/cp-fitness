// Version du texte de src/pages/athlete/HealthConsentPage.tsx, enregistrée avec chaque réponse.
// Si le texte change, changer aussi `HealthConsent::TEXT_VERSION` côté serveur (un test le vérifie).
export const HEALTH_CONSENT_VERSION = '2027-01-04-10'

export interface HealthConsent {
  status: 'pending' | 'granted' | 'refused'
  answeredAt: string | null
}
