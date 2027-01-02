import type { ClientProgramView } from '@/api/clientApi'
import type { MeasureGroup, MeasureLog, MeasureMetric } from '@/api/coachApi'
import { toNumber, type ChartLine } from './follow-up.ts'

export const MEASURE_GROUPS: { id: MeasureGroup; label: string }[] = [
  { id: 'body', label: 'Poids et mensurations' },
  { id: 'test', label: 'Tests' },
  { id: 'feeling', label: 'Ressenti' },
]

/** Mesures proposées au coach ; `usual` : déjà cochées au premier relevé ; `protocol` : protocoles de bilan qui la proposent. */
const CATALOG: (MeasureMetric & { usual?: boolean; protocol?: number[] })[] = [
  { id: 'weight', label: 'Poids', unit: 'kg', group: 'body', usual: true },
  { id: 'waist', label: 'Tour de taille', unit: 'cm', group: 'body', usual: true },
  { id: 'hips', label: 'Tour de hanches', unit: 'cm', group: 'body', usual: true },
  { id: 'chest', label: 'Tour de poitrine', unit: 'cm', group: 'body', usual: true },
  { id: 'arm', label: 'Tour de bras', unit: 'cm', group: 'body', usual: true },
  { id: 'thigh', label: 'Tour de cuisse', unit: 'cm', group: 'body', usual: true },
  { id: 'bodyFat', label: 'Masse grasse (estimation)', unit: '%', group: 'body' },
  { id: 'plank', label: 'Gainage (planche)', unit: 's', group: 'test', usual: true, protocol: [1, 2, 3] },
  { id: 'chair', label: 'Lever de chaise en 30 secondes', unit: 'répétitions', group: 'test', usual: true },
  { id: 'balanceRight', label: 'Tenir sur la jambe droite, yeux ouverts', unit: 's', group: 'test', usual: true, protocol: [1, 2, 3] },
  { id: 'balanceLeft', label: 'Tenir sur la jambe gauche, yeux ouverts', unit: 's', group: 'test', usual: true, protocol: [1, 2, 3] },
  { id: 'pushups', label: 'Pompes', unit: 'répétitions', group: 'test', protocol: [3] },
  { id: 'sidePlankRight', label: 'Gainage latéral, côté droit', unit: 's', group: 'test', protocol: [2, 3] },
  { id: 'sidePlankLeft', label: 'Gainage latéral, côté gauche', unit: 's', group: 'test', protocol: [2, 3] },
  { id: 'sitAndReach', label: 'Souplesse (assis, mains vers les pieds)', unit: 'cm', group: 'test' },
  { id: 'walk6', label: 'Marche de 6 minutes', unit: 'm', group: 'test', protocol: [2] },
  { id: 'cooper', label: 'Test de Cooper (12 minutes, sportif déjà entraîné)', unit: 'm', group: 'test' },
  { id: 'ruffier', label: 'Test de Ruffier (plus l’indice est bas, mieux c’est)', unit: '', group: 'test', protocol: [1, 2, 3] },
  { id: 'energy', label: 'Énergie', unit: 'sur 10', group: 'feeling', usual: true },
  { id: 'sleep', label: 'Sommeil', unit: 'sur 10', group: 'feeling', usual: true },
  { id: 'recovery', label: 'Récupération', unit: 'sur 10', group: 'feeling', usual: true },
  { id: 'motivation', label: 'Motivation', unit: 'sur 10', group: 'feeling', usual: true },
  { id: 'eating', label: 'Alimentation', unit: 'sur 10', group: 'feeling' },
  { id: 'hydration', label: 'Hydratation', unit: 'sur 10', group: 'feeling' },
]

export const MEASURE_CATALOG: MeasureMetric[] = CATALOG.map(({ id, label, unit, group }) => ({ id, label, unit, group }))
export const USUAL_MEASURES: MeasureMetric[] = MEASURE_CATALOG.filter((_, index) => CATALOG[index].usual)

/** Repères affichés au coach à côté du champ. */
const BALANCE = 'Moyenne : environ 40 s avant 60 ans, 30 s de 60 à 69 ans, 20 s de 70 à 79 ans, 10 s après. Arrêter à 45 s, appui à portée de main'
const SIDE_PLANK = 'Repère indicatif, adulte sans douleur : à travailler sous 20 s, bon dès 45 s'

export const MEASURE_REFERENCES: Record<string, string> = {
  plank: 'Repère indicatif, adulte sans douleur : à travailler sous 30 s, bon dès 60 s',
  // Moyennes de Springer et al. 2007 (549 adultes), doi.org/10.1519/00139143-200704000-00003
  balance: BALANCE,
  balanceRight: BALANCE,
  balanceLeft: 'Mêmes repères que la jambe droite',
  sidePlank: SIDE_PLANK,
  sidePlankRight: SIDE_PLANK,
  sidePlankLeft: SIDE_PLANK,
  pushups: 'Même version à chaque fois (pieds ou genoux), à comparer à lui-même',
  ruffier:
    '30 flexions en 45 s. Pouls par minute au repos (P1), juste après (P2), puis 1 minute après (P3) : (P1 + P2 + P3 − 200) ÷ 10. À éviter si genoux douloureux ou senior fragile. Faussé par les bêta-bloquants',
}

/** Ajoute les tests chiffrés d'un protocole de bilan, sans toucher aux mesures déjà choisies. */
export function withProtocolTests(log: MeasureLog, level: number): MeasureLog {
  const metrics = log.metrics.length > 0 ? log.metrics : USUAL_MEASURES
  const added = MEASURE_CATALOG.filter((item, index) => CATALOG[index].protocol?.includes(level) && !metrics.some(({ id }) => id === item.id))
  return { ...log, metrics: [...metrics, ...added] }
}

/** Un ressenti se note de 1 à 10. */
export const isPossible = (group: MeasureGroup, value: number) => group !== 'feeling' || (value >= 1 && value <= 10)

const WRITTEN_UNITS: Record<string, string[]> = { s: ['s', 'sec'], 'sur 10': ['sur10', '/10'], répétitions: ['rep', 'reps', 'répétitions'] }

/** Nombre tapé, seul ou avec l'unité du champ : « 82 », « 82,5 kg » ou « 7/10 ». Null sinon : « 0,9 m » n'est pas 0,9 cm. */
export function parseMeasure(text: string, unit: string): number | null {
  const [, number = '', written = ''] = /^(-?\d+(?:[.,]\d+)?)(.*)$/.exec(text.toLowerCase().replace(/\s/g, '')) ?? []
  const accepted = ['', ...(WRITTEN_UNITS[unit] ?? [unit.toLowerCase().replace(/\s/g, '')])]
  return number && accepted.includes(written) ? toNumber(number) : null
}

/** Le serveur renvoie `[]` à la place d'un objet vide. */
export function normalizeMeasureLog(log: Partial<MeasureLog> | null | undefined): MeasureLog {
  return {
    metrics: log?.metrics ?? [],
    records: (log?.records ?? []).map((record) => ({ date: record.date ?? '', values: { ...record.values } })),
  }
}

/** Date du jour sur l'appareil, au format du champ date : « 2026-12-31 ». */
export function today(now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Numéro du jour, ou null si la date est vide ou en cours de saisie. */
function dayNumber(date: string): number | null {
  const time = /^20\d\d-\d\d-\d\d$/.test(date) ? Date.parse(date) : NaN
  return Number.isNaN(time) ? null : time / 86_400_000
}

export function formatDay(date: string): string {
  return new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

type Records = NonNullable<ClientProgramView['measureLog']>['records']

/** Valeurs d'une mesure, de la plus ancienne à la plus récente. */
function points(records: Records, id: string) {
  return records
    .flatMap((record) => {
      const x = dayNumber(record.date)
      const value = toNumber(record.values?.[id])
      return x === null || value === null ? [] : [{ x, label: formatDay(record.date), value }]
    })
    .sort((a, b) => a.x - b.x)
}

/** Courbes d'un groupe de mesures, sans celles qui n'ont aucune valeur. */
export function measureLines(log: ClientProgramView['measureLog'], group: MeasureGroup): ChartLine[] {
  return (log?.metrics ?? [])
    .filter((metric) => metric.group === group)
    .map((metric): ChartLine => ({
      label: metric.label,
      unit: metric.unit,
      points: points(log?.records ?? [], metric.id),
      ...(group === 'feeling' ? { scale: [0, 10] } : {}),
    }))
    .filter((line) => line.points.length > 0)
}

/** Dernière valeur notée avant cette date. */
export function previousValue(log: MeasureLog, id: string, date: string) {
  const day = dayNumber(date)
  return day === null ? undefined : points(log.records, id).filter((point) => point.x < day).at(-1)
}
