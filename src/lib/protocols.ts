export interface MobilityRow {
  targetArea: string
  test: string
  side: 'Bi' | 'Droit' | 'Gauche'
  minutes: number
  score: string
  alertLimit: string
  normal: string
}

export interface MuscleRow {
  name: string
  side: 'Bi' | 'Droit' | 'Gauche'
  level: '' | 'Léger' | 'Modéré' | 'Important'
}

export interface CardioTestRow {
  test: string
  level: 'Débutant' | 'Intermédiaire' | 'Avancé' | 'Tous niveaux'
  minutes: number
  result: string
  interpretation: string
}

export interface StrengthTestRow {
  test: string
  side: 'Bi' | 'Droit' | 'Gauche'
  minutes: number
  score: string
  alertLimit: string
  normal: string
}

interface ProtocolLevelRow {
  lvls?: number[]
}

function filterByLevel<T extends ProtocolLevelRow>(list: T[], level: number): T[] {
  return list.filter((row) => !row.lvls || row.lvls.includes(level)).map((row) => ({ ...row }))
}

const MOB_ALL: (Omit<MobilityRow, 'test' | 'targetArea'> & { art: string; g: string; lvls: number[] })[] = [
  { art: 'Cheville+Hanche+Thoracique+Épaule', g: 'Overhead Squat', side: 'Bi', minutes: 2, score: '', alertLimit: 'Talons levés / effondrement / lordose', normal: 'Descente complète bras verticaux', lvls: [1, 2, 3] },
  { art: 'Cheville+Hanche+Genou+Dos', g: 'Deep Squat tenu 30s', side: 'Bi', minutes: 1.5, score: '', alertLimit: 'Talons levés ou dos arrondi', normal: 'Talons au sol, dos droit, genoux alignés', lvls: [1, 2, 3] },
  { art: 'Thoracique+Scapulas+Épaules', g: 'Wall Angel (debout)', side: 'Bi', minutes: 1.5, score: '', alertLimit: 'Dos décollé du mur / bras bloqués', normal: 'Dos et bras contre le mur tout le long', lvls: [1, 2, 3] },
  { art: 'Psoas+Rectus femoris+TFL+Hanche', g: 'Thomas Test modifié', side: 'Bi', minutes: 2, score: '', alertLimit: 'Cuisse levée / genou < 90° / abduction', normal: 'Cuisse à plat, genou 90°, pas abduction', lvls: [1, 2, 3] },
  { art: 'Épaule RI + RE + Scapula', g: 'Apley Scratch Test', side: 'Bi', minutes: 1.5, score: '', alertLimit: 'Distance mains > 5 cm', normal: 'Mains qui se touchent ou se chevauchent', lvls: [1, 2, 3] },
  { art: 'Cheville', g: 'Dorsiflexion genou fléchi (dist. mur)', side: 'Bi', minutes: 1.5, score: '', alertLimit: '< 10 cm', normal: '≥ 10 cm', lvls: [1, 2, 3] },
  { art: 'Chaîne postérieure (ischio-jambiers+lombaires)', g: 'Sit-and-Reach (assis-mains-pieds)', side: 'Bi', minutes: 1, score: '', alertLimit: "Doigts n'atteignent pas les pieds", normal: 'Mains dépassent les pieds (≥ 5 cm)', lvls: [1, 2, 3] },
  { art: 'Ischio+Hanche+Stabilité lombaire', g: 'Single-Leg RDL', side: 'Bi', minutes: 2, score: '', alertLimit: 'Oscillation > 5cm / genou fléchi', normal: 'Stable, jambe tendue, dos neutre', lvls: [2, 3] },
  { art: 'Ischio+Hanche+Stabilité lombaire', g: 'Active SLR (Straight Leg Raise)', side: 'Bi', minutes: 1.5, score: '', alertLimit: '< 70° / lombaires qui se soulèvent', normal: '70-90° sans compensation lombaire', lvls: [2, 3] },
  { art: 'Thoracique+Hanche+Tronc', g: 'Half-Kneeling Rotation', side: 'Bi', minutes: 2, score: '', alertLimit: '< 40° ou bassin qui tourne', normal: '≥ 45° rotation pure sans compensation', lvls: [2, 3] },
  { art: 'Hanche', g: 'Rotation interne (assis)', side: 'Bi', minutes: 1.5, score: '', alertLimit: '< 30°', normal: '30-45°', lvls: [2, 3] },
  { art: 'Hanche', g: 'Rotation externe (assis)', side: 'Bi', minutes: 1.5, score: '', alertLimit: '< 40°', normal: '40-60°', lvls: [2, 3] },
  { art: 'Thoracique', g: 'Extension (sur foam roller)', side: 'Bi', minutes: 1.5, score: '', alertLimit: 'Limitée / douleur', normal: 'Extension fluide et indolore', lvls: [3] },
  { art: 'Cervicale', g: 'Rotation', side: 'Bi', minutes: 1, score: '', alertLimit: '< 60°', normal: '70-80°', lvls: [3] },
]

export const MUSCLES_DEFAULT: MuscleRow[] = [
  { name: 'Psoas-iliaque', side: 'Bi', level: '' },
  { name: 'Ischio-jambiers', side: 'Bi', level: '' },
  { name: 'Adducteurs de hanche', side: 'Bi', level: '' },
  { name: 'Grand pectoral', side: 'Bi', level: '' },
  { name: 'Trapèze supérieur', side: 'Bi', level: '' },
]

const CARDIO_ALL: (Omit<CardioTestRow, 'test'> & { test: string; lvls: number[] })[] = [
  { test: 'Test de Ruffier (FC repos / effort / récup)', level: 'Tous niveaux', minutes: 5, result: '', interpretation: '', lvls: [1, 2, 3] },
  { test: 'Test de marche 6 minutes (6MWT)', level: 'Débutant', minutes: 8, result: '', interpretation: '', lvls: [2] },
  { test: 'Test Cooper (12 min)', level: 'Avancé', minutes: 15, result: '', interpretation: '', lvls: [3] },
  { test: 'Step Test (Harvard / 3 min)', level: 'Intermédiaire', minutes: 7, result: '', interpretation: '', lvls: [] },
]

const FORCE_ALL: (Omit<StrengthTestRow, 'test'> & { test: string; lvls: number[] })[] = [
  { test: 'Gainage (planche ventrale)', side: 'Bi', minutes: 1.5, score: '', alertLimit: '< 30 sec', normal: '≥ 60 sec', lvls: [1, 2, 3] },
  { test: 'Squat au poids du corps', side: 'Bi', minutes: 1.5, score: '', alertLimit: 'Talons levés / dos rond', normal: 'ROM complète, dos neutre', lvls: [1, 2, 3] },
  { test: 'Tenir sur une jambe (yeux ouverts)', side: 'Bi', minutes: 2, score: '', alertLimit: '< 20 sec', normal: '≥ 45 sec', lvls: [1, 2, 3] },
  { test: 'Gainage latéral', side: 'Bi', minutes: 2, score: '', alertLimit: '< 20 sec', normal: '≥ 45 sec', lvls: [2, 3] },
  { test: 'Hip Hinge (charnière de hanche)', side: 'Bi', minutes: 1.5, score: '', alertLimit: "Dos qui s'arrondit / genoux qui avancent", normal: 'Dos neutre, mouvement de hanche pur', lvls: [2, 3] },
  { test: 'Pompes (max reps, forme stricte)', side: 'Bi', minutes: 1.5, score: '', alertLimit: '< 10 reps', normal: '≥ 20 reps', lvls: [3] },
]

export const PROTOCOL_LEVELS: { key: 'express' | 'standard' | 'complet'; label: string; level: number }[] = [
  { key: 'express', label: 'Express', level: 1 },
  { key: 'standard', label: 'Standard', level: 2 },
  { key: 'complet', label: 'Complet', level: 3 },
]

export function protocolMobility(level: number): MobilityRow[] {
  return filterByLevel(MOB_ALL, level).map((row) => ({
    targetArea: row.art,
    test: row.g,
    side: row.side,
    minutes: row.minutes,
    score: row.score,
    alertLimit: row.alertLimit,
    normal: row.normal,
  }))
}

export function protocolCardio(level: number): CardioTestRow[] {
  return filterByLevel(CARDIO_ALL, level).map((row) => ({
    test: row.test,
    level: row.level,
    minutes: row.minutes,
    result: row.result,
    interpretation: row.interpretation,
  }))
}

export function protocolStrength(level: number): StrengthTestRow[] {
  return filterByLevel(FORCE_ALL, level).map((row) => ({
    test: row.test,
    side: row.side,
    minutes: row.minutes,
    score: row.score,
    alertLimit: row.alertLimit,
    normal: row.normal,
  }))
}

export interface WellbeingAxis {
  key: 'energie' | 'sommeil' | 'recup' | 'motiv' | 'nutri' | 'hydra'
  label: string
}

export const WELLBEING_AXES: WellbeingAxis[] = [
  { key: 'energie', label: 'Énergie' },
  { key: 'sommeil', label: 'Sommeil' },
  { key: 'recup', label: 'Récup.' },
  { key: 'motiv', label: 'Motivation' },
  { key: 'nutri', label: 'Nutrition' },
  { key: 'hydra', label: 'Hydratation' },
]

export function estimateOneRepMax(weightKg: number, reps: number): number {
  return Math.round(weightKg * (1 + reps / 30))
}

export const ONE_RM_PERCENTAGES = [100, 95, 90, 85, 80, 75, 70, 65, 60]

export const POSTURE_FRONT_OPTIONS = [
  'Symétrique',
  'Épaule droite abaissée',
  'Épaule gauche abaissée',
  'Inclinaison latérale droite',
  'Inclinaison latérale gauche',
  'Genou valgus (rentrant)',
  'Genou varus (sortant)',
]

export const POSTURE_PROFILE_OPTIONS = [
  'Posture neutre',
  'Hyperlordose lombaire',
  'Hypercyphose dorsale (dos rond)',
  'Tête en avant (forward head)',
  'Bassin antéversé',
  'Bassin rétroversé',
  'Sway back (dos cambré + bassin en avant)',
]

export const POSTURE_BACK_OPTIONS = [
  'Alignement correct',
  'Scoliose légère',
  'Scoliose marquée',
  'Scapulas décollées',
  'Asymétrie lombaire',
]

export const SMOKING_OPTIONS = ['Non', 'Occasionnel', 'Quotidien', 'Sevré']

export const HEALTH_TAGS: { id: string; label: string }[] = [
  { id: 'cardio', label: 'Cardiovasculaire' },
  { id: 'respi', label: 'Respiratoire' },
  { id: 'ortho', label: 'Orthopédique / articulaire' },
  { id: 'metabo', label: 'Métabolique / diabète' },
  { id: 'neuro', label: 'Neurologique' },
  { id: 'autre', label: 'Autre' },
]

export interface NapOption {
  id: string
  label: string
  sub?: string
  a: number
}

export const NAP_PRO: NapOption[] = [
  { id: 'bureau', label: 'Bureau / assis', sub: 'Sédentaire toute la journée', a: 0 },
  { id: 'debout', label: 'Debout / léger', sub: 'Caissier, vendeur, enseignant', a: 0.1 },
  { id: 'physleg', label: 'Physique modéré', sub: 'Artisan, commercial terrain', a: 0.25 },
  { id: 'physint', label: 'Physique intensif', sub: 'Maçon, déménageur, athlète professionnel', a: 0.45 },
]

export const NAP_SPORT: NapOption[] = [
  { id: 's0', label: 'Aucun sport', a: 0 },
  { id: 's12', label: '1–2 × / semaine', a: 0.075 },
  { id: 's34', label: '3–4 × / semaine', a: 0.15 },
  { id: 's56', label: '5–6 × / semaine', a: 0.225 },
  { id: 's7', label: 'Tous les jours', a: 0.3 },
  { id: 's2j', label: '2 séances / jour', a: 0.375 },
]

export const NAP_NEAT: NapOption[] = [
  { id: 'n-', label: 'Peu actif hors travail', sub: 'Voiture, sofa, <5 000 pas/j', a: -0.05 },
  { id: 'n0', label: 'Normal', sub: '~8 000 pas/j, sorties occasionnelles', a: 0 },
  { id: 'n+', label: 'Très actif au quotidien', sub: 'Marche, vélo, jardinage, >12 000 pas', a: 0.075 },
]

const SPORT_HYDRATION_ML: Record<string, number> = { s0: 0, s12: 250, s34: 500, s56: 750, s7: 750, s2j: 1000 }

/** Choix de Charles : aucun client mineur. Le serveur refuse aussi. */
export const ADULTS_ONLY = 'Le coaching est réservé aux personnes de 18 ans et plus.'

/** Âge tel qu'il est tapé dans un formulaire ; vide = pas encore renseigné. */
export function isUnderage(age: string): boolean {
  return age !== '' && Number(age) < 18
}

export interface EnergyProfile {
  weightKg: number
  heightCm: number
  age: number
  sex: string
  /** Identifiants de HEALTH_TAGS. */
  healthTags: string[]
}

/** Raison de ne donner aucun repère de calories, ou null si le calcul est possible. */
export function energyBlocker({ weightKg, heightCm, age, sex, healthTags }: EnergyProfile): string | null {
  const missing = [
    sex === 'Homme' || sex === 'Femme' ? null : 'le sexe',
    age > 0 ? null : 'l’âge',
    heightCm > 0 ? null : 'la taille',
    weightKg > 0 ? null : 'le poids',
  ].filter(Boolean)
  if (missing.length > 0) return `À renseigner dans le profil : ${missing.join(', ')}.`
  if (age < 18) return ADULTS_ONLY
  if (weightKg < 30 || weightKg > 300) return `Poids à vérifier dans le profil : ${weightKg} kg.`
  if (heightCm < 100 || heightCm > 230) return `Taille à vérifier dans le profil : ${heightCm} cm.`
  if (weightKg / (heightCm / 100) ** 2 < 18.5) {
    return 'Poids bas pour la taille : pas de repère de calories. À voir d’abord avec un médecin ou un diététicien.'
  }
  if (healthTags.includes('metabo')) {
    return 'Diabète ou trouble métabolique noté : l’alimentation se règle avec le médecin ou un diététicien.'
  }
  return null
}

/** Métabolisme de base estimé (Mifflin-St Jeor, établie chez l'adulte). */
export function calculateBmr(profile: EnergyProfile): number | null {
  if (energyBlocker(profile)) return null
  const base = 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age
  return Math.round(profile.sex === 'Homme' ? base + 5 : base - 161)
}

export interface EnergyTargets {
  maintenance: number
  deficit: number
  surplus: number
  /** Vrai quand la limite basse remplace le « −500 ». */
  deficitLimited: boolean
}

/** Repères de calories par jour. Le déficit ne descend jamais sous le métabolisme de base. */
export function energyTargets(bmr: number | null, activity: number): EnergyTargets | null {
  if (bmr === null) return null
  const maintenance = Math.round(bmr * activity)
  const deficit = Math.max(maintenance - 500, bmr)
  return { maintenance, deficit, surplus: maintenance + 300, deficitLimited: deficit > maintenance - 500 }
}

export function napMultiplier(proId: string, sportId: string, neatId: string): number {
  const pro = NAP_PRO.find((option) => option.id === proId) ?? NAP_PRO[0]
  const sport = NAP_SPORT.find((option) => option.id === sportId) ?? NAP_SPORT[2]
  const neat = NAP_NEAT.find((option) => option.id === neatId) ?? NAP_NEAT[1]
  return Math.min(2, Math.max(1.2, 1.2 + pro.a + sport.a + neat.a))
}

export function hydrationLitersPerDay(weightKg: number, sportId: string): number | null {
  if (!(weightKg > 0)) return null
  const sportMl = SPORT_HYDRATION_ML[sportId] ?? 0
  return Math.min(4, Math.round((weightKg * 35 + sportMl) / 100) / 10)
}

export interface MacroTargets {
  kcal: number
  protein: number
  carbs: number
  fat: number
  fiber: number
}

const MAX_PROTEIN_SHARE = 0.3
const MAX_FAT_SHARE = 0.35

/** Avertissement joint aux repères de nutrition, dans l'espace client et dans le PDF. */
export const NUTRITION_NOTICE =
  'Repères estimés à partir de votre profil ou notés par votre coach. Ils ne remplacent pas l’avis d’un médecin ou d’un diététicien. En cas d’allergie, de maladie, de traitement, de grossesse, d’allaitement ou de trouble alimentaire, ne les suivez pas sans leur accord.'

/** Répartit les calories. Les parts plafonnées gardent un total égal aux calories demandées. */
export function calculateMacros(kcal: number, weightKg: number): MacroTargets {
  const protein = Math.round(Math.min(weightKg * 1.8, (kcal * MAX_PROTEIN_SHARE) / 4))
  const fat = Math.round(Math.min(weightKg, (kcal * MAX_FAT_SHARE) / 9))
  const carbs = Math.round((kcal - protein * 4 - fat * 9) / 4)
  const fiber = Math.max(25, Math.min(45, Math.round((kcal / 1000) * 14)))
  return { kcal: Math.round(kcal), protein, carbs, fat, fiber }
}
