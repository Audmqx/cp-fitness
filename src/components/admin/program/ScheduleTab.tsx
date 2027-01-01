import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ProgramData } from '@/api/coachApi'
import { dayIndexes, matchSession } from '@/lib/today'
import { cn } from '@/lib/utils'

type ScheduleItem = ProgramData['weeklySchedule'][number]

interface ScheduleTabProps {
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

const emptyItem: ScheduleItem = { day: '', description: '', color: '#2563eb' }

/** Dit au coach ce que le client verra : sa séance du jour dépend de cette ligne. */
function rowHint(item: ScheduleItem, sessions: ProgramData['sessions']): { text: string; ok: boolean } | null {
  if (!item.day.trim() && !item.description.trim()) return null
  if (dayIndexes(item.day).length === 0) {
    return { ok: false, text: 'Jour non reconnu : écrivez par exemple « Lundi ». Sinon, la semaine ne s’affiche pas sur la page Séance du client.' }
  }
  const session = matchSession(item.description, sessions)
  return session
    ? { ok: true, text: `Séance reconnue : ${session.label}` }
    : { ok: false, text: 'Aucune séance de ce nom : le client verra seulement ce texte.' }
}

function RowHint({ hint }: { hint: ReturnType<typeof rowHint> }) {
  if (!hint) return null
  return <p className={cn('order-last w-full text-sm', hint.ok ? 'text-muted-foreground' : 'font-medium text-primary')}>{hint.text}</p>
}

export function ScheduleTab({ program, onChange }: ScheduleTabProps) {
  const items = program.weeklySchedule

  function update(index: number, patch: Partial<ScheduleItem>) {
    onChange({ weeklySchedule: items.map((item, i) => (i === index ? { ...item, ...patch } : item)) })
  }

  function add() {
    onChange({ weeklySchedule: [...items, { ...emptyItem }] })
  }

  function remove(index: number) {
    onChange({ weeklySchedule: items.filter((_, i) => i !== index) })
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Écrivez le jour et le nom exact de la séance : le client ouvre alors son espace sur la séance du jour.
      </p>
      <datalist id="planning-seances">
        {program.sessions.map((session) => (
          <option key={session.id} value={session.label} />
        ))}
      </datalist>
      {items.map((item, index) => (
        <div key={index} className="flex flex-wrap items-end gap-3 rounded-lg border p-3">
          <div className="flex flex-col gap-1.5">
            <Label>Jour</Label>
            <Input className="w-32" value={item.day} onChange={(event) => update(index, { day: event.target.value })} />
          </div>
          <div className="order-last flex w-full flex-col gap-1.5 sm:order-none sm:w-auto sm:flex-1">
            <Label>Description</Label>
            <Input list="planning-seances" value={item.description} onChange={(event) => update(index, { description: event.target.value })} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Couleur</Label>
            <Input
              type="color"
              className="w-16"
              value={item.color || '#2563eb'}
              onChange={(event) => update(index, { color: event.target.value })}
            />
          </div>
          <Button variant="destructive" size="sm" onClick={() => remove(index)}>
            Supprimer
          </Button>
          <RowHint hint={rowHint(item, program.sessions)} />
        </div>
      ))}
      <Button variant="outline" onClick={add} className="self-start">
        + Ajouter un jour
      </Button>
    </div>
  )
}
