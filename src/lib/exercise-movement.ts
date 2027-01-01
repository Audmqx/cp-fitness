import type { ProgramExerciseRow } from '@/api/coachApi'
import { normalize, rowFromLibrary, type LibraryExercise } from './library.ts'
import { exerciseCode } from './templates.ts'

/** Exercices du catalogue rangés par geste : ceux d'une même famille se remplacent entre eux. */
export const MOVEMENTS = {
  'Pousser devant soi': [
    'Développé couché barre', 'Développé couché haltères', 'Développé incliné haltères', 'Développé incliné barre', 'Développé couché au sol haltères',
    'Développé couché machine', 'Développé debout élastique', 'Pompes', 'Pompes sur les genoux', 'Pompes mains surélevées', 'Pompes pieds surélevés',
    'Pompes avec élastique', 'Pompes aux sangles', 'Dips aux barres parallèles', 'Dips lestés', 'Développé couché prise serrée', 'Pompes serrées',
  ],
  'Écarter les bras': ['Écarté haltères couché', 'Écarté poulie vis-à-vis', 'Pec deck machine'],
  'Pousser au-dessus de la tête': [
    'Développé militaire barre', 'Développé militaire haltères', 'Développé militaire prise serrée', 'Développé Arnold', 'Développé landmine un bras',
    'Développé kettlebell un bras', 'Développé épaules élastique', 'Presse militaire machine', 'Pompes piquées',
  ],
  'Tirer vers le bas': [
    'Traction pronation', 'Traction supination', 'Traction prise neutre', 'Traction assistée élastique', 'Traction excentrique', 'Tirage vertical poitrine',
    'Tirage vertical prise neutre', 'Tirage vertical élastique', 'Pull-over câble debout', 'Pull-over haltère',
    'Suspension active à la barre',
  ],
  'Tirer vers soi': [
    'Tirage horizontal câble', 'Tirage horizontal élastique', 'Rowing machine', 'Rowing barre buste penché', 'Rowing barre Yates', 'Rowing haltère un bras',
    'Rowing haltères poitrine appuyée', 'Rowing kettlebell un bras', 'Rowing inversé aux sangles', 'Rowing inversé barre basse',
  ],
  'Élever les bras sur le côté': ['Élévations latérales', 'Élévations latérales poulie', 'Élévations latérales élastique'],
  "Arrière de l'épaule": ['Oiseau haltères', 'Oiseau machine', 'Écarté arrière élastique', 'Face pull câble', 'Face pull élastique', 'Rotation externe élastique'],
  'Hausser les épaules': ['Shrug barre', 'Shrug haltères', 'Upright row barre'],
  'Plier les bras': [
    'Curl barre EZ', 'Curl haltères alternés', 'Curl marteau', 'Curl incliné haltères', 'Concentration curl', 'Curl poulie basse', 'Curl élastique',
    'Curl aux sangles', 'Curl au pupitre',
  ],
  'Tendre les bras': [
    'Extension triceps poulie haute', 'Extension triceps élastique', 'Extension triceps haltère au-dessus de la tête', 'Skullcrusher',
    'Extension triceps allongé haltères', 'Dips sur banc', 'Kickback triceps câble',
  ],
  'Squat sur deux jambes': [
    'Squat au poids du corps', 'Squat sur chaise', 'Squat gobelet', 'Squat élastique', 'Squat barre (back squat)', 'Squat avant (front squat)',
    'Hack squat machine', 'Presse à cuisses', 'Squat guidé (Smith machine)', 'Chaise contre un mur', 'Sumo squat haltère',
  ],
  'Jambe par jambe': [
    'Fentes arrière', 'Fentes arrière haltères', 'Fentes marchées', 'Fente statique', 'Bulgarian split squat', 'Montée sur banc', 'Descente de marche lente',
    'Leg press unilatéral',
  ],
  'Tendre la jambe': ['Leg extension'],
  'Soulever du sol': ['Soulevé de terre', 'Soulevé de terre trap bar'],
  'Basculer les hanches': [
    'SDT roumain haltères', 'Soulevé de terre roumain barre', 'Soulevé de terre roumain une jambe',
    'Soulevé de terre kettlebell', 'Soulevé de terre roumain élastique', 'Good morning barre',
  ],
  'Monter le bassin': [
    'Pont fessier', 'Pont fessier une jambe', 'Pont fessier élastique', 'Hip thrust barre', 'Hip thrust haltère', 'Hip thrust machine', 'Glute kickback câble',
    'Kickback fessier au sol',
  ],
  'Écarter la jambe': ['Abduction machine', 'Abduction debout élastique', 'Marche latérale élastique', 'Coquillage élastique'],
  'Serrer les jambes': ['Adduction machine', 'Adduction avec ballon'],
  'Plier la jambe': ['Leg curl couché', 'Leg curl assis machine', 'Leg curl au sol talons glissés', 'Leg curl aux sangles', 'Nordic curl'],
  Mollets: ['Extension mollets debout', 'Extension mollets assis', 'Calf raise leg press', 'Extension mollets sur marche', 'Extension mollets une jambe'],
  'Bas du dos': ['Extension lombaires', 'Superman au sol'],
  'Gainage sans bouger': [
    'Planche ventrale', 'Planche sur les genoux', 'Planche latérale', "Planche touches d'épaules", 'Gainage dynamique (Dead bug)', 'Bird dog', 'Hollow hold',
    'Pallof press',
  ],
  'Enrouler le buste': ['Crunch au sol', 'Crunch câble', 'Crunch inversé', 'Relevé de genoux suspendu', 'Relevé de jambes suspendu', 'Wheel rollout'],
  'Tourner le buste': ['Russian twist lesté', 'Rotation bûcheron élastique'],
  'Porter en marchant': ['Marche du fermier', 'Marche du fermier un bras'],
  'Cardio facile': ['Marche rapide', 'Course Zone 2', 'Vélo allure facile', 'Rameur allure régulière', 'Montée de genoux sur place'],
  'Cardio intense': ['HIIT vélo / rameur', 'Fractionné en côte', 'Corde à sauter HIIT', 'Burpees', 'Mountain climbers'],
  'Mouvement explosif': ['Squat sauté', 'Swing kettlebell', 'Lancer de médecine-ball au sol'],
  'Corps entier': ['Thruster haltères', 'Relevé turc kettlebell', "Marche de l'ours"],
  'Mobilité des hanches et des jambes': [
    'Mobilité cheville au mur', 'Mobilité hanches 90/90', 'Étirement fléchisseurs de hanche', 'Étirement ischio-jambiers', 'Étirement mollets au mur',
  ],
  'Mobilité du dos et des épaules': ['Rotation thoracique à quatre pattes', 'Chat-vache', "Glissés d'épaules au mur", 'Étirement pectoraux au mur'],
} satisfies Record<string, string[]>

export type Movement = keyof typeof MOVEMENTS

/** Familles assez proches pour compléter la liste quand la première manque de choix. */
const NEAR: Partial<Record<Movement, Movement[]>> = {
  'Tirer vers le bas': ['Tirer vers soi'],
  'Tirer vers soi': ['Tirer vers le bas'],
  'Squat sur deux jambes': ['Jambe par jambe'],
  'Jambe par jambe': ['Squat sur deux jambes'],
  'Tendre la jambe': ['Jambe par jambe', 'Squat sur deux jambes'],
  'Écarter les bras': ['Pousser devant soi'],
  'Basculer les hanches': ['Soulever du sol', 'Monter le bassin'],
  'Soulever du sol': ['Basculer les hanches'],
  'Monter le bassin': ['Basculer les hanches'],
  'Plier la jambe': ['Basculer les hanches'],
  'Enrouler le buste': ['Gainage sans bouger'],
  'Tourner le buste': ['Gainage sans bouger'],
  'Mouvement explosif': ['Corps entier'],
}

const BY_NAME = new Map(Object.entries(MOVEMENTS).flatMap(([movement, names]) => names.map((name) => [normalize(name), movement as Movement])))

export function movementOf(name: string): Movement | null {
  return BY_NAME.get(normalize(exerciseCode(name).name)) ?? null
}

/**
 * Exercices de la bibliothèque proches de `name`, les plus proches d'abord. À proximité égale, un matériel différent
 * passe devant : on remplace le plus souvent parce que le matériel manque ou qu'un geste gêne.
 * `available` : matériel du client, en texte libre. Ce qu'il peut faire chez lui vient en premier.
 */
export function similarExercises(name: string, library: LibraryExercise[], { excluded = [], available = '' }: { excluded?: string[]; available?: string } = {}): LibraryExercise[] {
  const wanted = normalize(exerciseCode(name).name)
  const source = library.find((exercise) => normalize(exercise.name) === wanted)
  const movement = movementOf(name)
  const near = movement ? (NEAR[movement] ?? []) : []
  const muscle = normalize(source?.muscleGroup)
  const skip = new Set([wanted, ...excluded.map((item) => normalize(exerciseCode(item).name))])

  const rank = (exercise: LibraryExercise): number => {
    const other = movementOf(exercise.name)
    if (movement && other === movement) return 0
    if (other && near.includes(other)) return 1
    // Exercice ajouté par le coach : pas de geste connu, on se fie au muscle.
    return muscle !== '' && normalize(exercise.muscleGroup) === muscle && (!movement || !other) ? 2 : 3
  }
  const ranked = library
    .filter((exercise) => normalize(exercise.name) !== '' && !skip.has(normalize(exercise.name)))
    .map((exercise) => ({ exercise, rank: rank(exercise) }))
    .filter((item) => item.rank < 3)

  // Un exercice par matériel avant d'en proposer un second avec le même.
  const seen = new Map<string, number>()
  return ranked
    .map((item) => {
      const key = `${item.rank}|${normalize(item.exercise.equipment)}`
      const sameEquipment = normalize(item.exercise.equipment) === normalize(source?.equipment)
      const turn = seen.get(key) ?? (sameEquipment ? 1 : 0)
      seen.set(key, turn + 1)
      return { ...item, turn }
    })
    .map((item) => ({ ...item, missing: canDo(item.exercise, available) ? 0 : 1 }))
    .sort((a, b) => (a.rank === 2 ? 1 : 0) - (b.rank === 2 ? 1 : 0) || a.missing - b.missing || a.rank - b.rank || a.turn - b.turn)
    .map((item) => item.exercise)
}

const KNOWN_EQUIPMENT = ['barre', 'haltere', 'banc', 'poulie', 'elastique', 'machine', 'kettlebell', 'sangle', 'ballon', 'medecine', 'velo', 'tapis', 'rameur', 'corde', 'poids du corps', 'support', 'chaise']

/** Vrai si tout le matériel de l'exercice est cité dans le texte du coach, ou si ce texte est vide. */
function canDo(exercise: LibraryExercise, available: string): boolean {
  const text = normalize(available)
  // « Salle de sport » ne cite aucun matériel : ne rien trier. « Aucun » ou « sans matériel » : poids du corps d'abord.
  const named = KNOWN_EQUIPMENT.some((name) => text.includes(name)) || /\b(aucun|sans|rien)\b/.test(text)
  if (!named) return true
  return (exercise.equipment ?? '').split('+').every((part) => {
    const name = normalize(part).replace(/s$/, '')
    if (name === '' || name === 'poids du corp') return true
    // « Barre de traction » n'est pas une barre à charger.
    return (name === 'barre' ? text.replaceAll('barre de traction', '') : text).includes(name)
  })
}

/** Le plus de marge des deux : remplacer ne doit pas rendre la séance plus dure. */
function easierRir(current: string, proposed: string): string {
  const values = [current, proposed].map((text) => (/^\d+$/.test(text.trim()) ? Number(text) : null))
  return values[0] !== null && (values[1] === null || values[0] > values[1]) ? current : proposed
}

/** Ligne remplacée : le repère de superset et le nombre de séries restent, la charge est à choisir de nouveau. */
export function replaceRow(row: ProgramExerciseRow, exercise: LibraryExercise): ProgramExerciseRow {
  const next = rowFromLibrary(exercise)
  const { code } = exerciseCode(row.exercise)
  return { ...next, exercise: code ? `${code} ${next.exercise}` : next.exercise, rir: easierRir(row.rir ?? '', next.rir), sets: (row.sets ?? '').trim() || next.sets }
}
