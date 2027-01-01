import { LoadError } from '@/components/LoadError'
import { Badge } from '@/components/ui/badge'
import { useClientHistory } from '@/hooks/useClientHistory'
import { useToday } from '@/hooks/useToday'
import { RATING_LABELS } from '@/lib/workout'
import { ENERGY } from '@/lib/messages'
import { weekSummaries } from '@/lib/next-month'

interface WeeksFromSessionsProps {
  clientId: number
  /** Accord santé en cours : sinon ni forme ni gêne. */
  healthAllowed: boolean
}

/** Semaines remplies toutes seules par les séances et les points de la semaine du client. */
export function WeeksFromSessions({ clientId, healthAllowed }: WeeksFromSessionsProps) {
  const today = useToday()
  const { history, failed, reload } = useClientHistory(clientId)
  if (failed) return <LoadError message="Les semaines n’ont pas pu se charger." onRetry={() => void reload()} />
  if (!history) return <p className="text-sm text-muted-foreground">Chargement…</p>
  const weeks = weekSummaries(history.logs, history.messages, today)
  if (weeks.length === 0) return <p className="text-sm text-muted-foreground">Les semaines se rempliront toutes seules dès sa première séance.</p>
  return (
    <ul className="divide-y rounded-lg border px-4">
      {weeks.map((week) => (
        <li key={week.monday.toISOString()} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm">
          <span className="w-40 font-medium">Semaine du {week.monday.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
          <span className="w-28">{week.done === 0 ? 'Aucune séance' : `${week.done} séance${week.done > 1 ? 's' : ''}`}</span>
          {week.ratings.length > 0 ? <span className="text-muted-foreground">{week.ratings.map((rating) => RATING_LABELS[rating] ?? rating).join(', ')}</span> : null}
          {healthAllowed && week.energy ? <span className="text-muted-foreground">Forme : {ENERGY[week.energy - 1]}</span> : null}
          {healthAllowed && week.pain.length > 0 ? <Badge variant="destructive">Gêne : {week.pain.join(', ')}</Badge> : null}
        </li>
      ))}
    </ul>
  )
}
