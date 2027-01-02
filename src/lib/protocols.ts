import { isMinor } from './minors.ts'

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
  { art: 'Ischio+Hanche+Stabilité lombaire', g: 'Single-Leg RDL', side: 'Bi', minutes: 2, score: '', alertLimit: 'Oscillation > 5 cm / genou d’appui qui bouge', normal: 'Stable, genou d’appui légèrement fléchi, dos neutre', lvls: [2, 3] },
  { art: 'Hanche+Dos', g: 'Charnière de hanche (bâton le long du dos)', side: 'Bi', minutes: 1, score: '', alertLimit: 'Dos qui s’arrondit ou bâton qui décolle', normal: 'Hanches en arrière, dos neutre, bâton en contact', lvls: [2, 3] },
  { art: 'Ischio+Hanche+Stabilité lombaire', g: 'Active SLR (Straight Leg Raise)', side: 'Bi', minutes: 1.5, score: '', alertLimit: '< 70° / lombaires qui se soulèvent', normal: '70-90° sans compensation lombaire', lvls: [2, 3] },
  { art: 'Thoracique+Hanche+Tronc', g: 'Half-Kneeling Rotation', side: 'Bi', minutes: 2, score: '', alertLimit: '< 40° ou bassin qui tourne', normal: '≥ 45° rotation pure sans compensation', lvls: [2, 3] },
  { art: 'Hanche', g: 'Rotation interne (assis)', side: 'Bi', minutes: 1.5, score: '', alertLimit: '< 30°', normal: '30-45°', lvls: [2, 3] },
  { art: 'Hanche', g: 'Rotation externe (assis)', side: 'Bi', minutes: 1.5, score: '', alertLimit: '< 40°', normal: '40-60°', lvls: [2, 3] },
  { art: 'Thoracique', g: 'Extension (sur foam roller)', side: 'Bi', minutes: 1.5, score: '', alertLimit: 'Limitée / douleur', normal: 'Extension fluide et indolore', lvls: [3] },
  { art: 'Cervicale', g: 'Rotation', side: 'Bi', minutes: 1, score: '', alertLimit: '< 60°', normal: '70-80°', lvls: [3] },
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

/** Ajoute les tests du protocole qui manquent : ceux déjà là, notés ou non, ne changent pas. */
export function withProtocolMobility(rows: MobilityRow[], level: number): MobilityRow[] {
  const names = rows.map((row) => row.test.trim().toLowerCase())
  return [...rows, ...protocolMobility(level).filter((row) => !names.includes(row.test.toLowerCase()))]
}

/** Au-delà, l'estimation devient trop imprécise. */
export const ONE_RM_MAX_REPS = 10

/** Charge maximale estimée (formule d'Epley). Une seule répétition : c'est déjà la charge maximale. Null hors de 1 à 10 répétitions. */
export function estimateOneRepMax(weightKg: number, reps: number): number | null {
  if (!(weightKg > 0) || !Number.isInteger(reps) || reps < 1 || reps > ONE_RM_MAX_REPS) return null
  return reps === 1 ? weightKg : Math.round(weightKg * (1 + reps / 30))
}

export const ONE_RM_PERCENTAGES = [100, 95, 90, 85, 80, 75, 70, 65, 60]

export const POSTURE_FRONT_OPTIONS = [
  'Symétrique',
  'Épaule droite abaissée',
  'Épaule gauche abaissée',
  'Inclinaison latérale droite',
  'Inclinaison latérale gauche',
  'Genoux rentrants',
  'Genoux vers l’extérieur',
]

export const POSTURE_PROFILE_OPTIONS = [
  'Posture neutre',
  'Bas du dos très creusé',
  'Haut du dos arrondi',
  'Tête en avant',
  'Bassin basculé vers l’avant',
  'Bassin basculé vers l’arrière',
  'Dos cambré et bassin en avant',
]

export const POSTURE_BACK_OPTIONS = [
  'Alignement correct',
  'Dos qui semble dévié',
  'Dos nettement dévié : conseiller un avis médical',
  'Omoplates décollées',
  'Bas du dos asymétrique',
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
  if (isMinor(age)) return 'Client mineur : pas de repère de calories. À voir avec ses parents et un professionnel de santé.'
  const missing = [
    sex === 'Homme' || sex === 'Femme' ? null : 'le sexe',
    age > 0 ? null : 'l’âge',
    heightCm > 0 ? null : 'la taille',
    weightKg > 0 ? null : 'le poids',
  ].filter(Boolean)
  if (missing.length > 0) return `À renseigner dans le profil : ${missing.join(', ')}.`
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

export interface EnergyEstimates {
  maintenance: number
  /** Null quand une sèche ferait passer sous le métabolisme de base, ou si le poids est déjà proche du minimum. */
  deficit: [number, number] | null
  surplus: [number, number]
  /** Marge d'erreur minimale, à appliquer à chaque chiffre. */
  margin: number
}

const MIN_BMI_FOR_DEFICIT = 20

/** Estimations à expliquer pendant un bilan, arrondies à 50 kcal. */
export function energyEstimates(profile: EnergyProfile, activity: number): EnergyEstimates | null {
  const bmr = calculateBmr(profile)
  if (bmr === null) return null
  const maintenance = Math.round((bmr * activity) / 50) * 50
  const floor = Math.ceil(bmr / 50) * 50
  const tooLight = profile.weightKg / (profile.heightCm / 100) ** 2 < MIN_BMI_FOR_DEFICIT
  const noDeficit = tooLight || maintenance - 300 < floor
  return {
    maintenance,
    deficit: noDeficit ? null : [Math.max(maintenance - 500, floor), maintenance - 300],
    surplus: [maintenance + 200, maintenance + 300],
    margin: Math.round(maintenance / 100) * 10,
  }
}

export const PROTEIN_PER_KG = [1.5, 1.6, 1.7, 1.8, 1.9, 2, 2.1, 2.2]

/** Protéines par jour, à 5 g près. Au-delà d'un IMC de 30, le poids retenu est plafonné pour ne pas gonfler le chiffre. */
export function proteinGramsPerDay(weightKg: number, heightCm: number, perKg: number): number {
  const referenceKg = Math.min(weightKg, 30 * (heightCm / 100) ** 2)
  return Math.round((referenceKg * perKg) / 5) * 5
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

/** Avertissement joint aux conseils de nutrition, dans l'espace client. */
export const NUTRITION_NOTICE =
  'Repères notés par votre coach. Ils ne remplacent pas l’avis d’un médecin ou d’un diététicien. En cas d’allergie, de maladie, de traitement, de grossesse, d’allaitement ou de trouble alimentaire, ne les suivez pas sans leur accord.'
