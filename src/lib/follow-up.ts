import type { ClientProgramView } from '@/api/clientApi'

type Phases = NonNullable<ClientProgramView['phases']>
type LoadProgress = NonNullable<ClientProgramView['loadProgress']>
type Nutrition = NonNullable<ClientProgramView['nutrition']>

/** Courbe de charge d'un exercice, calculée par le serveur à partir des séances faites. */
export interface SessionLoad {
  label: string
  points: { date: string; value: number }[]
}

/** Nombre lisible, ou null si le coach n'a rien saisi. Accepte « 22,5 » (anciens dossiers importés). */
export function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const number = Number(String(value).replace(',', '.'))
  return Number.isFinite(number) ? number : null
}

export function formatNumber(value: number): string {
  return value.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
}

/** Semaines couvertes par chaque phase : « Semaines 5 à 8 ». Vide quand la durée n'est pas renseignée. */
export function phaseWeeks(phases: Phases): string[] {
  let next = 1
  return phases.map((phase) => {
    const weeks = toNumber(phase.weeks) ?? 0
    if (weeks <= 0) return ''
    const first = next
    next += weeks
    return weeks === 1 ? `Semaine ${first}` : `Semaines ${first} à ${next - 1}`
  })
}

/** Une courbe : `x` place le point (jour ou semaine), `label` le nomme. */
export interface ChartLine {
  label: string
  unit: string
  points: { x: number; label: string; value: number }[]
  /** Échelle imposée, quand le zéro ou une note maximale a un sens. */
  scale?: [number, number]
}

/** Lignes de charges ayant au moins une valeur, sans les semaines vides. */
export function progressLines(lines: LoadProgress): ChartLine[] {
  return lines
    .map((line) => ({
      label: line.label,
      unit: '',
      points: (line.values ?? []).flatMap((raw, index) => {
        const value = toNumber(raw)
        return value === null ? [] : [{ x: index + 1, label: `Semaine ${index + 1}`, value }]
      }),
    }))
    .filter((line) => line.points.length > 0)
}

/** Charges lues dans les séances faites : la plus lourde de chaque séance. */
export function sessionLoadLines(lines: SessionLoad[] | undefined): ChartLine[] {
  return (lines ?? []).map(({ label, points }) => ({
    label,
    unit: 'kg',
    points: points.map(({ date, value }) => ({
      x: Date.parse(date) / 86_400_000,
      label: new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }),
      value,
    })),
  }))
}

const sameName = (label: string) => label.trim().toLowerCase().replace(/\s+/g, ' ')

/** Charges d'un client : une seule courbe par exercice, celle des séances quand elle existe. */
export function loadLines(sessions: SessionLoad[] | undefined, manual: LoadProgress): ChartLine[] {
  const automatic = sessionLoadLines(sessions)
  const names = automatic.map(({ label }) => sameName(label))
  const noted = progressLines(manual).filter(({ label }) => !names.includes(sameName(label)))
  return [...automatic, ...noted.map((line) => ({ ...line, label: `${line.label || 'Charge'} (noté par le coach)` }))]
}

/** Nombre de séances par semaine, sans la semaine en cours, pas encore finie. `weeks` : la plus récente d'abord. */
export function attendanceLine(weeks: { monday: Date; done: number }[]): ChartLine {
  return {
    label: 'Séances par semaine',
    unit: '',
    scale: [0, Math.max(2, ...weeks.map(({ done }) => done))],
    points: weeks.slice(1).reverse().map(({ monday, done }) => ({
      x: monday.getTime() / 86_400_000,
      label: `Semaine du ${monday.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`,
      value: done,
    })),
  }
}

/**
 * Graduations rondes autour des valeurs. L'échelle couvre au moins 5 % de la valeur : 200 g de différence
 * sur la balance ne doivent pas ressembler à une chute.
 */
export function chartTicks(values: number[]): number[] {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = Math.max(max - min, Math.max(Math.abs(min), Math.abs(max)) * 0.05) || 1
  const low = (min + max - span) / 2
  const power = 10 ** Math.floor(Math.log10(span / 2))
  const step = power * ([1, 2, 5, 10].find((size) => size * power >= span / 2) ?? 10)
  const first = Math.floor(low / step)
  const last = Math.ceil((low + span) / step)
  return Array.from({ length: last - first + 1 }, (_, index) => Number(((first + index) * step).toFixed(6)))
}

const MACROS = [
  { key: 'kcal', label: 'Calories', unit: 'kcal' },
  { key: 'protein', label: 'Protéines', unit: 'g' },
  { key: 'carbs', label: 'Glucides', unit: 'g' },
  { key: 'fat', label: 'Lipides', unit: 'g' },
  { key: 'fiber', label: 'Fibres', unit: 'g' },
] as const

/** Objectifs du jour renseignés : une valeur à 0 veut dire que le coach ne l'a pas remplie. */
export function macroTargets(macros: Nutrition['macros'] | undefined) {
  return MACROS.flatMap(({ key, label, unit }) => {
    const value = toNumber(macros?.[key])
    return value ? [{ label, unit, value }] : []
  })
}
