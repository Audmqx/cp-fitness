// Offres et prix affichés sur l'accueil et sur /tarifs. Charles fixe chaque prix : rien ne se change ici sans son accord.
export interface Offer {
  title: string
  /** « À partir de », affiché plus petit que le prix. */
  pricePrefix?: string
  price: string
  /** Ce que couvre le prix : durée, nombre de personnes, mois. */
  unit: string
  /** Second prix, toujours montré avec le premier. */
  secondPrice?: string
  /** Programmes en ligne : prix des mois suivants, aussi affiché sur l'accueil. */
  nextMonth?: string
  forWhom: string
  includes: string[]
  /** Limite de l'offre, montrée avec un tiret et non une coche. */
  notIncluded?: string
}

export const IN_PERSON: Offer[] = [
  {
    title: 'Coaching individuel',
    price: '70 €',
    unit: 'la séance de 60 minutes',
    secondPrice: '650 € les 10 séances, soit 65 € la séance',
    forWhom: 'Pour progresser avec un coach rien que pour vous.',
    includes: [
      'Déplacement compris à Nice',
      'Avec les 10 séances : programme sur mesure et espace client',
    ],
  },
  {
    title: 'Coaching à deux',
    price: '80 €',
    unit: 'la séance de 60 minutes, pour deux',
    secondPrice: '700 € les 10 séances, soit 35 € par personne et par séance',
    forWhom: 'Pour s’entraîner en couple ou entre amis.',
    includes: [
      'Déplacement compris à Nice',
      'Avec les 10 séances : programme sur mesure et espace client',
    ],
  },
  {
    title: 'Petit groupe',
    price: '15 €',
    unit: 'par personne, le cours de 60 minutes',
    secondPrice: '120 € les 10 cours, soit 12 € le cours',
    forWhom: 'De 4 à 8 personnes, chacun à son niveau.',
    includes: ['Sur demande, à Nice', 'Cours maintenu à partir de 4 inscrits'],
  },
]

export const ONLINE: Offer[] = [
  {
    title: 'Programme seul',
    price: '119 €',
    unit: 'le premier mois',
    secondPrice: 'Puis 59 € par mois si vous continuez',
    nextMonth: '59 €',
    forWhom: 'Vous savez vous entraîner, mais vous ne savez plus quoi faire.',
    includes: [
      'Un programme d’un mois créé sur mesure après votre bilan',
      'Votre espace client : séances guidées, historique et progression',
      'Aucun renouvellement automatique',
    ],
    notIncluded: 'Vous vous entraînez seul, sans suivi entre les séances',
  },
  {
    title: 'Programme avec suivi',
    price: '169 €',
    unit: 'le premier mois',
    secondPrice: 'Puis 119 € par mois, jusqu’à votre demande d’arrêt',
    nextMonth: '119 €',
    forWhom: 'Vous débutez, ou vous voulez être corrigé et encouragé.',
    includes: [
      'Le même programme et le même espace client',
      'Un appel de 15 minutes chaque semaine',
      'Jusqu’à 2 vidéos courtes corrigées par semaine',
      'Des échanges sur WhatsApp ou par e-mail, avec une réponse par jour ouvré',
      'Un bilan en fin de mois',
      'Arrêt par simple e-mail, à la fin du mois payé',
    ],
  },
]

export const COMPANY: Offer = {
  title: 'Cours en entreprise',
  pricePrefix: 'À partir de',
  price: '120 €',
  unit: 'l’heure, sur devis',
  forWhom: 'Pour vos équipes, de Cannes aux portes de Monaco, jusqu’à 12 personnes, tous niveaux.',
  includes: ['Dans vos locaux ou à proximité', 'Déplacement compris à Nice', 'Séance unique ou régulière'],
}
