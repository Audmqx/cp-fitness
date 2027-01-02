import type { ProgramData } from '@/api/coachApi'

type OldParts = Pick<ProgramData, 'wellbeing' | 'monthlyMetrics' | 'physicalTests'>

const WELLBEING: Record<string, string> = {
  energie: 'Énergie',
  sommeil: 'Sommeil',
  recup: 'Récupération',
  motiv: 'Motivation',
  nutri: 'Alimentation',
  hydra: 'Hydratation',
}

export const WITHOUT_OLD_VALUES: OldParts = { wellbeing: {}, monthlyMetrics: [], physicalTests: { cardio: [], strength: [] } }

/** Ce que le coach avait vraiment noté. Le bien-être à 5 et 5 était la valeur de départ de l'écran, pas une réponse du client. */
export function oldValues({ wellbeing, monthlyMetrics, physicalTests }: OldParts): { label: string; text: string }[] {
  const unit = (text: string) => (text ? ` ${text}` : '')
  return [
    ...Object.entries(wellbeing ?? {})
      .filter(([, value]) => value && !(value.initial === 5 && value.current === 5))
      .map(([key, { initial, current }]) => ({ label: WELLBEING[key] ?? key, text: `${initial} au départ, puis ${current} sur 10` })),
    ...(monthlyMetrics ?? []).map(({ label, start, current, unit: name }) => ({ label, text: `${start}${unit(name)} au départ, puis ${current}${unit(name)}` })),
    ...(physicalTests?.cardio ?? [])
      .filter((row) => row.result?.trim() || row.interpretation?.trim())
      .map((row) => ({ label: row.test, text: [row.result, row.interpretation].filter((text) => text?.trim()).join(', ') })),
    ...(physicalTests?.strength ?? [])
      .filter((row) => row.score?.trim())
      .map((row) => ({ label: row.side === 'Bi' ? row.test : `${row.test}, côté ${row.side.toLowerCase()}`, text: row.score })),
  ]
}
