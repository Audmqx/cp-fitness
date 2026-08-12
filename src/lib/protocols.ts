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
  { key: 'express', label: '⚡ Express', level: 1 },
  { key: 'standard', label: '📋 Standard', level: 2 },
  { key: 'complet', label: '🔍 Complet', level: 3 },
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
