import type { ClientProgramView } from '@/api/clientApi'

type Phases = NonNullable<ClientProgramView['phases']>
type LoadProgress = NonNullable<ClientProgramView['loadProgress']>
type Nutrition = NonNullable<ClientProgramView['nutrition']>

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

export interface ProgressLine {
  label: string
  points: { week: number; value: number }[]
}

/** Lignes de progression ayant au moins une valeur, sans les semaines vides. */
export function progressLines(lines: LoadProgress): ProgressLine[] {
  return lines
    .map((line) => ({
      label: line.label,
      points: (line.values ?? []).flatMap((raw, index) => {
        const value = toNumber(raw)
        return value === null ? [] : [{ week: index + 1, value }]
      }),
    }))
    .filter((line) => line.points.length > 0)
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
