import type { ProgramData } from '@/api/coachApi'

export const FISH_ADVICE = 'Mangez du poisson 2 fois par semaine, dont une fois un poisson gras : sardine, maquereau ou saumon.'

/** Conseils prêts à l'emploi, les mêmes pour tous les clients. Cochés d'office avec la première semaine type. */
export const ADVICE: readonly string[] = [
  'Mangez des protéines à chaque repas : viande, poisson, œufs, laitage, tofu ou légumes secs.',
  'Remplissez la moitié de votre assiette de légumes, midi et soir. Ajoutez 2 fruits par jour.',
  'Choisissez souvent des féculents complets, et des légumes secs au moins 2 fois par semaine.',
  FISH_ADVICE,
  'Cuisinez à l’huile d’olive ou de colza. Salez peu.',
  'Buvez de l’eau tout au long de la journée, davantage quand il fait chaud ou que vous vous entraînez.',
  'Limitez les boissons sucrées et les produits très transformés. Pour l’alcool, le moins possible.',
  'Mangez 2 à 3 h avant la séance, ou une petite collation 1 h avant. Après, votre repas habituel suffit.',
  'Un repas plus riche n’efface pas vos efforts. Reprenez normalement au repas suivant, sans vous priver.',
  'Visez au moins 7 h de sommeil par nuit. Mal dormir peut donner plus faim.',
]

/** Proposé, et coché d'office, seulement pour qui ne mange ni viande ni poisson. Début repris par HealthData.php, qui l'efface au retrait de l'accord. */
export const B12_ADVICE =
  'Sans viande ni poisson, parlez de la vitamine B12 à votre médecin ou pharmacien. Sans œufs ni laitages non plus, un complément est nécessaire.'

const noMeatNorFish = (avoid: readonly string[]) => avoid.includes('viande') && avoid.includes('poissons')

/** La liste pour ce client : pas de conseil sur le poisson s'il l'évite, la vitamine B12 s'il évite aussi la viande. */
export const adviceFor = (avoid: readonly string[]) => [
  ...ADVICE.filter((rule) => rule !== FISH_ADVICE || !avoid.includes('poissons')),
  ...(noMeatNorFish(avoid) ? [B12_ADVICE] : []),
]

/** Conseils cochés après un changement des aliments à éviter. */
export function adjustAdvice(rules: readonly string[], avoid: readonly string[]): string[] {
  const kept = rules.filter((rule) => rule !== B12_ADVICE && (rule !== FISH_ADVICE || !avoid.includes('poissons')))
  return noMeatNorFish(avoid) && rules.length > 0 ? [...kept, B12_ADVICE] : kept
}

/** Jamais coché d'office, ni proposé pour un mineur : la balance peut peser sur le moral. */
export const WEIGHING_ADVICE =
  'Si vous vous pesez, faites-le le matin, une fois par semaine. Regardez l’évolution sur un mois, pas le chiffre du jour.'

/** Compléments prêts à l'emploi. Dose de créatine : limite de l'Anses (avis NUT-2026-SA-0093). Caféine : EFSA, 400 mg par jour. */
export const SUPPLEMENTS: readonly ProgramData['nutrition']['supplements'][number][] = [
  {
    name: 'Créatine monohydrate',
    dose: '3 g par jour, pas plus',
    timing: 'au moment de votre choix, avec un verre d’eau',
    note: 'Peut aider sur les efforts courts, intenses et répétés. Le poids peut monter un peu au début : c’est surtout de l’eau. Jamais en cas de problème aux reins.',
  },
  {
    name: 'Protéines en poudre (lait ou végétales)',
    dose: '20 à 30 g de protéines',
    timing: 'en collation ou après la séance',
    note: 'Seulement si vos repas n’en apportent pas assez. Allergie ou intolérance au lait : prenez la version végétale.',
  },
  {
    name: 'Café (pas de gélules ni de « pré-workout »)',
    dose: '1 tasse, 2 au plus',
    timing: '1 h avant la séance, et au moins 8 h avant le coucher',
    note: 'Si vous le supportez bien. Pas plus de 400 mg de caféine par jour en tout, thé et sodas compris. À éviter en cas de problème de cœur, de tension ou d’anxiété.',
  },
]

/** Affiché au client sous ses compléments. */
export const SUPPLEMENTS_NOTE =
  'Facultatif : vos repas passent d’abord. Demandez l’avis de votre médecin ou pharmacien avant d’en prendre, et ne cumulez pas les produits. Jamais pendant une grossesse ou un allaitement. Choisissez un produit conforme à la norme NF EN 17444.'
