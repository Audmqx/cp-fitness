import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { ProgramData } from '@/api/coachApi'
import { DEFAULT_COLOR, scheduleItems, scheduleRows, weekDay, type ScheduleRow } from '@/lib/schedule'

interface ScheduleTabProps {
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

export function ScheduleTab({ program, onChange }: ScheduleTabProps) {
  const rows = scheduleRows(program.weeklySchedule)

  function commit(next: ScheduleRow[]) {
    onChange({ weeklySchedule: scheduleItems(next) })
  }

  function update(index: number, patch: Partial<ScheduleRow>) {
    commit(rows.map((row, i) => (i === index ? { ...row, ...patch, stored: true } : row)))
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
        Écrivez la description et choisissez la couleur. Un jour laissé sans description n’est pas montré au client.
      </p>
      <ul className="flex flex-col gap-2">
        {rows.map((row, index) => {
          const day = weekDay(row.day)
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
              {row.stored && day && !row.description.trim() ? (
                <p className="order-last basis-full text-sm text-primary">Sans description : pas encore montré au client.</p>
              ) : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
