import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ProgramData } from '@/api/coachApi'
import { dayIndexes, matchSession } from '@/lib/today'

type ScheduleItem = ProgramData['weeklySchedule'][number]

interface ScheduleTabProps {
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

const emptyItem: ScheduleItem = { day: '', description: '', color: '#2563eb' }

/** Dit au coach ce que le client verra : sa séance du jour dépend de cette ligne. */
function rowHint(item: ScheduleItem, sessions: ProgramData['sessions']): string {
  if (!item.day.trim() && !item.description.trim()) return ''
  if (dayIndexes(item.day).length === 0) return 'Jour non reconnu : écrivez par exemple « Lundi ». Sinon, la semaine ne s’affiche pas sur la page Séance du client.'
  const session = matchSession(item.description, sessions)
  return session ? `Séance reconnue : ${session.label}` : 'Aucune séance de ce nom : le client verra seulement ce texte.'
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
      {items.map((item, index) => (
        <div key={index} className="flex flex-wrap items-end gap-3 rounded-lg border p-3">
          <div className="flex flex-col gap-1.5">
            <Label>Jour</Label>
            <Input className="w-32" value={item.day} onChange={(event) => update(index, { day: event.target.value })} />
          </div>
          <div className="flex flex-1 flex-col gap-1.5">
            <Label>Description</Label>
            <Input value={item.description} onChange={(event) => update(index, { description: event.target.value })} />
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
          <p className="w-full text-xs text-muted-foreground empty:hidden">{rowHint(item, program.sessions)}</p>
        </div>
      ))}
      <Button variant="outline" onClick={add} className="self-start">
        + Ajouter un jour
      </Button>
    </div>
  )
}
