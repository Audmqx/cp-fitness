// Offres et prix affichés sur l'accueil et sur /tarifs. Charles fixe chaque prix : rien ne se change ici sans son accord.
export interface Offer {
  title: string
  /** « À partir de », affiché plus petit que le prix. */
  pricePrefix?: string
  price: string
  /** Ce que couvre le prix : durée, nombre de personnes, mois. */
  unit: string
  /** Second prix ou précision sur le prix, toujours montré avec le premier. */
  secondPrice?: string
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
    price: '129 €',
    unit: 'par mois',
    secondPrice: 'Le même prix chaque mois, sans renouvellement automatique',
    forWhom: 'Vous savez vous entraîner, mais vous ne savez plus quoi faire.',
    includes: [
      'Un programme sur mesure créé après votre bilan, puis adapté chaque mois si vous continuez',
      'Votre espace client : séances guidées, historique et progression',
    ],
    notIncluded: 'Vous vous entraînez seul, sans suivi entre les séances',
  },
  {
    title: 'Programme avec suivi',
    price: '199 €',
    unit: 'par mois, jusqu’à votre demande d’arrêt',
    secondPrice: 'Ou 3 mois payés en une fois : 507 €, soit 169 € par mois et 90 € d’économie',
    forWhom: 'Vous débutez, ou vous voulez être corrigé et encouragé.',
    includes: [
      'Le même programme et le même espace client',
      'Je réponds à vos questions et je corrige vos vidéos sur WhatsApp, 5 jours sur 7',
      'Un bilan en fin de mois',
      'Au mois : la formule continue chaque mois ; vous l’arrêtez par simple e-mail, avant la fin du mois payé',
      'Par 3 mois : elle s’arrête toute seule, sans renouvellement automatique',
    ],
  },
]

export const COMPANY: Offer = {
  title: 'Cours en entreprise',
  pricePrefix: 'À partir de',
  price: '120 €',
  unit: 'l’heure, sur devis',
  forWhom: 'Pour vos équipes, à Nice et ses alentours, jusqu’à 12 personnes, tous niveaux.',
  includes: ['Dans vos locaux ou à proximité', 'Déplacement compris à Nice', 'Séance unique ou régulière'],
}
