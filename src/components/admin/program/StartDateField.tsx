import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ProgramData } from '@/api/coachApi'
import { useToday } from '@/hooks/useToday'
import { positionText, programPosition } from '@/lib/program-weeks'

interface StartDateFieldProps {
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

/** Date de début : elle situe la semaine en cours, pour le coach et pour le client. */
export function StartDateField({ program, onChange }: StartDateFieldProps) {
  const today = useToday()
  const position = programPosition(program.startDate, program.phases, today)
  return (
    <div className="mb-4 flex flex-col gap-1.5">
      <Label htmlFor="start-date">Début du programme</Label>
      <Input id="start-date" type="date" className="h-11 w-48 [color-scheme:dark]" value={program.startDate ?? ''} onChange={(event) => onChange({ startDate: event.target.value || null })} />
      <p className="text-sm text-muted-foreground">
        {position
          ? `${positionText(position)}. ${position.state === 'after' ? 'Choisissez une nouvelle date, ou videz-la si le suivi est terminé, puis publiez.' : 'Le client le voit une fois publié.'}`
          : 'Avec la date et la durée des phases, le client voit sa semaine en cours et vous êtes prévenu quand le programme se termine.'}
      </p>
    </div>
  )
}
