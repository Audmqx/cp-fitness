import type { ClientProfile } from '@/api/coachApi'
import { Button } from '@/components/ui/button'
import { useToday } from '@/hooks/useToday'
import { erasureDates, hasEnded } from '@/lib/coaching-end'
import { isoDay, photoDate } from '@/lib/photos'

interface EndNoticeProps {
  client: ClientProfile
  endedOn: string
  onEdit: () => void
  onResume: () => void
}

/** Rappelle en haut de la fiche la fin notée et ce qui va s'effacer. */
export function EndNotice({ client, endedOn, onEdit, onResume }: EndNoticeProps) {
  const today = useToday()
  const { health, account } = erasureDates(endedOn, client.noFollowUp)
  const healthGone = health !== null && health <= isoDay(today)
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-primary/40 bg-accent px-3 py-2 text-sm">
      <p className="font-medium">
        {client.noFollowUp ? 'Pas de suite après le bilan du' : hasEnded(endedOn, today) ? 'Accompagnement terminé le' : 'Accompagnement jusqu’au'} {photoDate(endedOn)}
      </p>
      <p>
        {health === null ? '' : healthGone ? 'Santé, photos et échanges effacés. ' : `Santé, photos et échanges effacés à partir du ${photoDate(health)}. `}
        Fiche entière effacée à partir du {photoDate(account)}.
      </p>
      <div className="flex flex-wrap gap-x-4">
        <Button variant="link" className="h-11 px-0 sm:h-8" onClick={onResume}>
          Reprendre l’accompagnement
        </Button>
        <Button variant="link" className="h-11 px-0 sm:h-8" onClick={onEdit}>
          Modifier
        </Button>
      </div>
    </div>
  )
}
