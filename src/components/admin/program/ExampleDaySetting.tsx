import { ChevronDown } from 'lucide-react'
import { ExampleDay } from '@/components/athlete/ExampleDay'
import { exampleDayBlocker, MEAL_GOALS, type MealGoal } from '@/lib/meals'
import type { EnergyProfile } from '@/lib/protocols'
import { cn } from '@/lib/utils'

interface ExampleDaySettingProps {
  profile: Pick<EnergyProfile, 'age' | 'weightKg' | 'heightCm' | 'healthTags'>
  value: MealGoal | null
  onChange: (value: MealGoal | null) => void
}

const CHOICES: { id: MealGoal | null; label: string }[] = [
  { id: null, label: 'Aucune' },
  { id: 'perte', label: MEAL_GOALS.perte },
  { id: 'masse', label: MEAL_GOALS.masse },
]

/** Le coach choisit la journée type que le client lit dans « Mon suivi ». */
export function ExampleDaySetting({ profile, value, onChange }: ExampleDaySettingProps) {
  const blocker = exampleDayBlocker(profile)

  return (
    <section className="flex flex-col gap-3 rounded-lg border p-3">
      <h3 className="text-sm font-semibold">Journée type du client</h3>
      <p className="text-sm text-muted-foreground">
        Un exemple général, le même pour tous ceux qui ont cet objectif, qui change chaque jour. Le client le lit dans
        « Mon suivi » et ne règle rien.
      </p>
      <p className="text-sm font-medium">
        Posez d’abord la question au client. Laissez « Aucune » en cas d’allergie, maladie, traitement, grossesse, allaitement,
        trouble alimentaire actuel ou passé, ou poids bas.
      </p>
      <div role="group" aria-label="Journée type du client" className="grid gap-2 sm:grid-cols-3">
        {CHOICES.map(({ id, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={value === id}
            disabled={id !== null && blocker !== null}
            onClick={() => onChange(id)}
            className={cn(
              'min-h-11 rounded-lg border px-3 text-sm font-medium transition-colors disabled:opacity-50',
              value === id ? 'border-primary bg-primary/10' : 'border-border enabled:hover:border-primary/60',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {blocker ? (
        <p className="text-sm text-muted-foreground">
          {blocker} {value ? 'Choisissez « Aucune », puis enregistrez.' : ''}
        </p>
      ) : null}
      {value ? (
        <details className="group/day border-t border-border/70">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-medium [&::-webkit-details-marker]:hidden">
            Ce que le client voit aujourd’hui, après « Enregistrer »
            <ChevronDown aria-hidden className="size-4 transition-transform group-open/day:rotate-180" />
          </summary>
          <ExampleDay goal={value} />
        </details>
      ) : null}
    </section>
  )
}
