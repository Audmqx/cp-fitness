import type { ClientProgramView } from '@/api/clientApi'
import type { MeasureGroup, MeasureLog, MeasureMetric } from '@/api/coachApi'
import { toNumber, type ChartLine } from './follow-up.ts'

export const MEASURE_GROUPS: { id: MeasureGroup; label: string }[] = [
  { id: 'body', label: 'Poids et mensurations' },
  { id: 'test', label: 'Tests' },
]

/** Mesures proposées au coach ; `usual` : déjà cochées au premier relevé. */
const CATALOG: (MeasureMetric & { usual?: boolean })[] = [
  { id: 'weight', label: 'Poids', unit: 'kg', group: 'body', usual: true },
  { id: 'waist', label: 'Tour de taille', unit: 'cm', group: 'body', usual: true },
  { id: 'hips', label: 'Tour de hanches', unit: 'cm', group: 'body', usual: true },
  { id: 'chest', label: 'Tour de poitrine', unit: 'cm', group: 'body', usual: true },
  { id: 'arm', label: 'Tour de bras', unit: 'cm', group: 'body', usual: true },
  { id: 'thigh', label: 'Tour de cuisse', unit: 'cm', group: 'body', usual: true },
  { id: 'bodyFat', label: 'Masse grasse (estimation)', unit: '%', group: 'body' },
  { id: 'plank', label: 'Gainage (planche)', unit: 's', group: 'test', usual: true },
  { id: 'chair', label: 'Lever de chaise en 30 secondes', unit: 'répétitions', group: 'test', usual: true },
  { id: 'balance', label: 'Tenir sur une jambe, yeux ouverts', unit: 's', group: 'test', usual: true },
  { id: 'pushups', label: 'Pompes', unit: 'répétitions', group: 'test' },
  { id: 'sidePlank', label: 'Gainage latéral', unit: 's', group: 'test' },
  { id: 'sitAndReach', label: 'Souplesse (assis, mains vers les pieds)', unit: 'cm', group: 'test' },
  { id: 'walk6', label: 'Marche de 6 minutes', unit: 'm', group: 'test' },
  { id: 'cooper', label: 'Test de Cooper (12 minutes, sportif déjà entraîné)', unit: 'm', group: 'test' },
  { id: 'ruffier', label: 'Test de Ruffier (plus l’indice est bas, mieux c’est)', unit: '', group: 'test' },
]

export const MEASURE_CATALOG: MeasureMetric[] = CATALOG.map(({ id, label, unit, group }) => ({ id, label, unit, group }))
export const USUAL_MEASURES: MeasureMetric[] = MEASURE_CATALOG.filter((_, index) => CATALOG[index].usual)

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
    .map((metric) => ({ label: metric.label, unit: metric.unit, points: points(log?.records ?? [], metric.id) }))
    .filter((line) => line.points.length > 0)
}

/** Dernière valeur notée avant cette date. */
export function previousValue(log: MeasureLog, id: string, date: string) {
  const day = dayNumber(date)
  return day === null ? undefined : points(log.records, id).filter((point) => point.x < day).at(-1)
}
