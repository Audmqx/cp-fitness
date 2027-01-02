import { ArrowDown, ArrowUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { ProgramData } from '@/api/coachApi'
import type { PlanData } from '@/lib/sessions'

type Phase = ProgramData['phases'][number]

interface PhasesTabProps {
  program: PlanData
  onChange: (patch: Partial<PlanData>) => void
}

const emptyPhase: Phase = { label: '', weeks: 1, description: '', intensityPct: 0, color: '#2563eb' }

export function PhasesTab({ program, onChange }: PhasesTabProps) {
  const phases = program.phases

  function update(index: number, patch: Partial<Phase>) {
    onChange({ phases: phases.map((phase, i) => (i === index ? { ...phase, ...patch } : phase)) })
  }

  function add() {
    onChange({ phases: [...phases, { ...emptyPhase }] })
  }

  function remove(index: number) {
    const { label, description } = phases[index]
    if ((label.trim() || description.trim()) && !window.confirm(`Supprimer la phase « ${label || 'sans nom'} » ?`)) return
    onChange({ phases: phases.filter((_, i) => i !== index) })
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= phases.length) return
    const next = [...phases]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange({ phases: next })
  }

  return (
    <div className="flex flex-col gap-4">
      {phases.map((phase, index) => (
        <div key={index} className="rounded-lg border p-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`phase-nom-${index}`}>Nom</Label>
              <Input id={`phase-nom-${index}`} className="h-11" value={phase.label} onChange={(event) => update(index, { label: event.target.value })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`phase-semaines-${index}`}>Semaines</Label>
              <Input id={`phase-semaines-${index}`} className="h-11"
                type="number"
                min={0}
                value={phase.weeks}
                onChange={(event) => update(index, { weeks: Number(event.target.value) })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`phase-intensite-${index}`}>Intensité (%)</Label>
              <Input id={`phase-intensite-${index}`} className="h-11"
                type="number"
                min={0}
                max={100}
                value={phase.intensityPct}
                onChange={(event) => update(index, { intensityPct: Number(event.target.value) })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`phase-couleur-${index}`}>Couleur</Label>
              <Input id={`phase-couleur-${index}`} className="h-11"
                type="color"
                value={phase.color || '#2563eb'}
                onChange={(event) => update(index, { color: event.target.value })}
              />
            </div>
          </div>
          <div className="mt-3 flex flex-col gap-1.5">
            <Label htmlFor={`phase-description-${index}`}>Description</Label>
            <Textarea id={`phase-description-${index}`} value={phase.description} onChange={(event) => update(index, { description: event.target.value })} />
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <Button aria-label="Monter" variant="outline" size="icon" className="size-11" onClick={() => move(index, -1)} disabled={index === 0}>
              <ArrowUp />
            </Button>
            <Button aria-label="Descendre" variant="outline" size="icon" className="size-11" onClick={() => move(index, 1)} disabled={index === phases.length - 1}>
              <ArrowDown />
            </Button>
            <Button variant="destructive" className="h-11" onClick={() => remove(index)}>
              Supprimer
            </Button>
          </div>
        </div>
      ))}
      <Button variant="outline" onClick={add} className="h-11 self-start">
        + Ajouter une phase
      </Button>
    </div>
  )
}
