import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { ProgramData } from '@/api/coachApi'
import type { PlanData } from '@/lib/sessions'
import { DEFAULT_COLOR, scheduleItems, scheduleRows, weekDay, type ScheduleRow } from '@/lib/schedule'
import { dayIndexes, linkedSession } from '@/lib/today'
import { cn } from '@/lib/utils'

interface ScheduleTabProps {
  program: PlanData
  onChange: (patch: Partial<PlanData>) => void
}

/** Radix refuse une valeur vide. */
const NO_SESSION = 'aucune'

/** Dit au coach ce que le client verra : sa séance du jour dépend de cette ligne. */
function rowHint(row: ScheduleRow, sessions: ProgramData['sessions']): { text: string; ok: boolean } | null {
  if (!row.description.trim()) {
    return row.stored && weekDay(row.day) ? { ok: false, text: 'Sans description : pas encore montré au client.' } : null
  }
  if (dayIndexes(row.day).length === 0) {
    return { ok: false, text: 'Jour non reconnu : écrivez par exemple « Lundi ». Sinon, la semaine ne s’affiche pas sur la page Séance du client.' }
  }
  if (linkedSession(row, sessions)) return null
  return { ok: true, text: 'Le client verra seulement ce texte, sans séance à ouvrir.' }
}

export function ScheduleTab({ program, onChange }: ScheduleTabProps) {
  const rows = scheduleRows(program.weeklySchedule)

  function commit(next: ScheduleRow[]) {
    onChange({ weeklySchedule: scheduleItems(next) })
  }

  function update(index: number, patch: Partial<ScheduleRow>) {
    commit(rows.map((row, i) => (i === index ? { ...row, ...patch, stored: true } : row)))
  }

  /** La description se remplit avec le nom de la séance, sauf si le coach a écrit autre chose. */
  function chooseSession(index: number, id: string) {
    const row = rows[index]
    const before = linkedSession(row, program.sessions)
    const named = !row.description.trim() || row.description.trim() === before?.label.trim()
    const session = program.sessions.find((item) => item.id === id)
    update(index, {
      sessionId: session?.id,
      // Sans séance, garder un texte qui la nomme la relierait aussitôt.
      description: session ? (named ? session.label : row.description) : before && linkedSession({ description: row.description }, program.sessions) ? '' : row.description,
    })
  }

  function addSameDay(index: number) {
    const added = { day: rows[index].day, description: '', color: DEFAULT_COLOR, stored: true }
    commit(rows.toSpliced(index + 1, 0, added))
  }

  function clear(index: number) {
    const { day, description } = rows[index]
    if (description.trim() && !window.confirm(`Effacer « ${description} »${day ? ` (${day})` : ''} ?`)) return
    commit(rows.filter((_, i) => i !== index))
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Choisissez la séance de chaque jour : le client ouvre alors son espace dessus. Pour un repos ou une marche, écrivez simplement le texte. Un jour laissé vide n’est pas montré au client.
      </p>
      <ul className="flex flex-col gap-2">
        {rows.map((row, index) => {
          const day = weekDay(row.day)
          const hint = rowHint(row, program.sessions)
          const name = day ?? (row.day || 'cette ligne')
          return (
            <li key={index} className="flex flex-wrap items-center gap-2 rounded-lg border p-3 sm:gap-3">
              {day ? (
                <span className="flex-1 font-medium sm:w-28 sm:flex-none">{day}</span>
              ) : (
                <Input
                  className="h-11 flex-1 sm:w-28 sm:flex-none"
                  aria-label="Jour"
                  placeholder="Jour"
                  value={row.day}
                  onChange={(event) => update(index, { day: event.target.value })}
                />
              )}
              {program.sessions.length > 0 ? (
                <Select value={linkedSession(row, program.sessions)?.id ?? NO_SESSION} onValueChange={(value) => chooseSession(index, value)}>
                  <SelectTrigger aria-label={`Séance, ${name}`} className="order-last w-full data-[size=default]:h-11 sm:order-none sm:w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_SESSION}>Pas de séance</SelectItem>
                    {program.sessions.map((session) => (
                      <SelectItem key={session.id} value={session.id}>
                        {session.label || 'Séance sans nom'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
              <Input
                className="order-last h-11 basis-full sm:order-none sm:flex-1 sm:basis-0"
                aria-label={`Description, ${name}`}
                placeholder="Ex. : haut du corps, repos, marche"
                value={row.description}
                onChange={(event) => update(index, { description: event.target.value })}
              />
              <Input
                type="color"
                className="h-11 w-14 shrink-0 p-1"
                aria-label={`Couleur, ${name}`}
                value={row.color || DEFAULT_COLOR}
                onChange={(event) => update(index, { color: event.target.value })}
              />
              <Button
                variant="outline"
                className={`size-11 shrink-0 ${row.description.trim() ? '' : 'invisible'}`}
                aria-label={`Ajouter une autre activité, ${name}`}
                title="Ajouter une autre activité ce jour-là"
                onClick={() => addSameDay(index)}
              >
                <Plus />
              </Button>
              <Button
                variant="destructive"
                className="size-11 shrink-0"
                aria-label={`Effacer, ${name}`}
                title="Effacer"
                disabled={!row.stored}
                onClick={() => clear(index)}
              >
                <X />
              </Button>
              {hint ? (
                <p className={cn('order-last basis-full text-sm', hint.ok ? 'text-muted-foreground' : 'text-primary')}>{hint.text}</p>
              ) : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
