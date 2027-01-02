export interface HealthQuestion {
  text: string
  help?: string
}

/**
 * Inspiré du questionnaire officiel des sportifs adultes (QS-SPORT, Cerfa 15699*01). Question 9 élargie aux maladies
 * déjà suivies : l'officiel vise surtout des sportifs déjà licenciés.
 */
export const HEALTH_QUESTIONS: { title: string; questions: HealthQuestion[] }[] = [
  {
    title: 'Ces 12 derniers mois',
    questions: [
      { text: 'Un membre de votre famille est-il décédé subitement d’une cause cardiaque ou inexpliquée ?' },
      { text: 'Avez-vous ressenti une douleur dans la poitrine, des palpitations, un essoufflement inhabituel ou un malaise ?' },
      { text: 'Avez-vous eu un épisode de respiration sifflante (asthme) ?' },
      { text: 'Avez-vous eu une perte de connaissance ?' },
      { text: 'Si vous avez arrêté le sport 30 jours ou plus pour des raisons de santé, avez-vous repris sans l’accord d’un médecin ?', help: 'Pas concerné ? Répondez non.' },
      { text: 'Avez-vous commencé un traitement médical de longue durée ?', help: 'Hors contraception et désensibilisation aux allergies.' },
    ],
  },
  {
    title: 'Aujourd’hui',
    questions: [
      {
        text: 'Ressentez-vous encore une douleur, un manque de force ou une raideur à la suite d’un problème osseux, articulaire ou musculaire ?',
        help: 'Fracture, entorse, luxation, déchirure, tendinite… survenue ces 12 derniers mois.',
      },
      { text: 'Votre pratique sportive est-elle interrompue pour des raisons de santé ?' },
      {
        text: 'Êtes-vous suivi pour une maladie, enceinte, ou pensez-vous avoir besoin d’un avis médical pour faire du sport ?',
        help: 'Par exemple : cœur, tension, diabète, poumons, épilepsie, accouchement ou opération récents. Répondez oui aussi si un médecin vous a déjà déconseillé un effort.',
      },
    ],
  },
]

export const QUESTION_COUNT = HEALTH_QUESTIONS.reduce((sum, group) => sum + group.questions.length, 0)

/** `null` tant qu'une réponse manque. Un seul oui suffit pour demander un avis médical. */
export function healthResult(answers: (boolean | undefined)[]): 'clear' | 'medical' | null {
  const given = Array.from({ length: QUESTION_COUNT }, (_, index) => answers[index])
  if (given.some((answer) => answer === undefined)) return null
  return given.includes(true) ? 'medical' : 'clear'
}
