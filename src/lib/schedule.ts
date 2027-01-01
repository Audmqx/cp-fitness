export interface ScheduleItem {
  day: string
  description: string
  color: string
  /** Séance choisie dans la liste. Absent : elle est cherchée dans le texte. */
  sessionId?: string
}

/** Ligne affichée au coach. `stored` est faux pour un jour proposé, pas encore rempli. */
export interface ScheduleRow extends ScheduleItem {
  stored: boolean
}

export const WEEK_DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
export const DEFAULT_COLOR = '#2563eb'

export function weekDay(name: string | null | undefined): string | undefined {
  const wanted = (name ?? '').trim().toLowerCase()
  return WEEK_DAYS.find((day) => day.toLowerCase() === wanted)
}

/** Les sept jours dans l'ordre, puis les lignes nommées autrement (« Jour 1 »), sans rien perdre. */
export function scheduleRows(items: ScheduleItem[]): ScheduleRow[] {
  const stored = items.map((item) => ({ ...item, description: item.description ?? '', stored: true }))
  return [
    ...WEEK_DAYS.flatMap((day) => {
      const rows = stored.filter((item) => weekDay(item.day) === day)
      return rows.length > 0 ? rows : [{ day, description: '', color: DEFAULT_COLOR, stored: false }]
    }),
    ...stored.filter((item) => !weekDay(item.day)),
  ]
}

/** Lignes à enregistrer : les jours proposés mais jamais remplis n'en font pas partie. */
export function scheduleItems(rows: ScheduleRow[]): ScheduleItem[] {
  return rows.filter((row) => row.stored).map(({ stored: _, ...item }) => item)
}

/** Ce que voit le client : un jour de la semaine sans description ne lui apprend rien. */
export function filledDays(items: ScheduleItem[] | null | undefined): ScheduleItem[] {
  return (items ?? []).filter((item) => item.description?.trim() || (item.day && !weekDay(item.day)))
}

const OLD_LABELS: Record<string, string> = { 'Lundi A': 'Lundi', 'Mercredi B': 'Mercredi', 'Vendredi C': 'Vendredi' }

/** Retire la lettre de séance des anciens noms par défaut. Les noms écrits par le coach ne changent pas. */
export function withoutSessionLetters(labels: string[]): string[] {
  return labels.map((label) => OLD_LABELS[label] ?? label)
}
