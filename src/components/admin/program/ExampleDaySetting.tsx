import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { ClientProfile } from '@/api/coachApi'
import { ExampleDay } from '@/components/athlete/ExampleDay'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { adaptedDay, dayNeeds, type ExampleDaySettings, type SavedDayNeeds } from '@/lib/meal-portions'
import { exampleDay, exampleDayBlocker, MEAL_GOALS, type MealGoal } from '@/lib/meals'
import { energyBlocker, HEALTH_TAGS, NAP_NEAT, NAP_PRO, NAP_SPORT, PROTEIN_PER_KG } from '@/lib/protocols'
import { cn } from '@/lib/utils'

interface ExampleDaySettingProps {
  client: ClientProfile
  healthTags: string[]
  goal: MealGoal | null
  needs: SavedDayNeeds | null
  onChange: (goal: MealGoal | null, needs: SavedDayNeeds | null) => void
}

const GOALS: { id: MealGoal | null; label: string }[] = [
  { id: null, label: 'Aucune' },
  { id: 'perte', label: MEAL_GOALS.perte },
  { id: 'masse', label: MEAL_GOALS.masse },
]

const ACTIVITIES = [
  { key: 'pro', label: 'Travail', options: NAP_PRO },
  { key: 'sport', label: 'Sport', options: NAP_SPORT },
  { key: 'neat', label: 'Reste de la journée', options: NAP_NEAT },
] as const

const DAYS = 14

/** Le coach choisit la journée type que le client lit dans « Mon suivi », avec des quantités générales ou adaptées. */
export function ExampleDaySetting({ client, healthTags, goal, needs, onChange }: ExampleDaySettingProps) {
  const [adapted, setAdapted] = useState(needs !== null)
  const [settings, setSettings] = useState<ExampleDaySettings>({
    activity: needs?.activity ?? { pro: '', sport: '', neat: '' },
    proteinPerKg: needs?.proteinPerKg ?? 1.8,
  })

  const profile = {
    weightKg: client.weightKg ?? 0,
    heightCm: client.heightCm ?? 0,
    age: client.age ?? 0,
    sex: client.sex ?? '',
    healthTags,
  }
  const blocker = exampleDayBlocker(profile)
  const notedIssue = HEALTH_TAGS.find(({ id }) => id !== 'ortho' && healthTags.includes(id))
  const adaptedBlocker =
    client.healthConsent.status !== 'granted'
      ? 'Quantités adaptées : disponibles après l’accord santé du client.'
      : (energyBlocker(profile) ??
        (notedIssue ? `Problème de santé noté dans le profil (${notedIssue.label}) : pas de quantités adaptées.` : null))

  const calculate = (nextGoal: MealGoal, next: ExampleDaySettings): SavedDayNeeds | null => {
    const result = adaptedBlocker ? null : dayNeeds(profile, nextGoal, next)
    return result && { ...result, ...next, weightKg: profile.weightKg }
  }

  function chooseGoal(next: MealGoal | null) {
    onChange(next, next && adapted ? calculate(next, settings) : null)
  }
  function chooseAdapted(next: boolean) {
    setAdapted(next)
    if (goal) onChange(goal, next ? calculate(goal, settings) : null)
  }
  function changeSettings(next: ExampleDaySettings) {
    setSettings(next)
    if (goal) onChange(goal, calculate(goal, next))
  }

  const complete = Object.values(settings.activity).every(Boolean)
  const current = goal && adapted ? calculate(goal, settings) : null
  const outdated = needs !== null && (current?.kcal !== needs.kcal || current?.protein !== needs.protein)

  return (
    <section className="flex flex-col gap-3 rounded-lg border p-3">
      <h3 className="text-sm font-semibold">Journée type du client</h3>
      <p className="text-sm text-muted-foreground">
        Quatre repas d’exemple, qui changent chaque jour. Le client les lit dans « Mon suivi » et ne règle rien.
      </p>
      <p className="text-sm font-medium">
        Posez d’abord la question au client. Laissez « Aucune » en cas d’allergie, maladie (des reins surtout), traitement,
        grossesse, allaitement, trouble alimentaire actuel ou passé, ou poids bas.
      </p>
      <Choices
        label="Journée type du client"
        options={GOALS.map(({ id, label }) => ({ label, pressed: goal === id, disabled: id !== null && blocker !== null, onClick: () => chooseGoal(id) }))}
      />
      {blocker ? (
        <p className="text-sm text-muted-foreground">
          {blocker} {goal ? 'Choisissez « Aucune », puis enregistrez.' : ''}
        </p>
      ) : null}

      {goal && !blocker ? (
        <div className="flex flex-col gap-3 border-t border-border/70 pt-3">
          <p className="text-sm font-medium">Quantités</p>
          <Choices
            label="Quantités"
            options={[
              { label: 'Générales, les mêmes pour tous', pressed: !adapted, onClick: () => chooseAdapted(false) },
              { label: 'Adaptées à ce client', pressed: adapted, disabled: adaptedBlocker !== null && !adapted, onClick: () => chooseAdapted(true) },
            ]}
          />
          {adaptedBlocker ? (
            <p className="text-sm text-muted-foreground">
              {adaptedBlocker} {adapted ? 'Choisissez « Générales », puis enregistrez.' : ''}
            </p>
          ) : null}

          {adapted && !adaptedBlocker ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {ACTIVITIES.map(({ key, label, options }) => (
                  <div key={key} className="flex min-w-0 flex-col gap-1.5">
                    <Label htmlFor={`day-${key}`}>{label}</Label>
                    <Select
                      value={settings.activity[key]}
                      onValueChange={(value) => changeSettings({ ...settings, activity: { ...settings.activity, [key]: value } })}
                    >
                      <SelectTrigger id={`day-${key}`} className="min-h-11 w-full">
                        <SelectValue placeholder="À choisir" />
                      </SelectTrigger>
                      <SelectContent>
                        {options.map((option) => (
                          <SelectItem key={option.id} value={option.id}>
                            {option.sub ? `${option.label} (${option.sub})` : option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor="day-protein">Protéines par kg de poids</Label>
                  <Select
                    value={String(settings.proteinPerKg)}
                    onValueChange={(value) => changeSettings({ ...settings, proteinPerKg: Number(value) })}
                  >
                    <SelectTrigger id="day-protein" className="min-h-11 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROTEIN_PER_KG.map((value) => (
                        <SelectItem key={value} value={String(value)}>
                          {value.toLocaleString('fr-FR')} g/kg
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {!complete ? (
                <p className="text-sm" role="status">
                  Choisissez les trois niveaux d’activité. En attendant, le client voit les quantités générales.
                </p>
              ) : null}
              {complete && !current ? (
                <p className="text-sm" role="status">
                  Pas de perte de poids adaptée pour ce client : les calories passeraient trop bas, ou le poids est déjà proche du
                  minimum conseillé. Choisissez « Aucune » ou un autre objectif.
                </p>
              ) : null}
              {needs && !outdated ? <Result needs={needs} /> : null}
              {outdated ? (
                <div className="flex flex-wrap items-center gap-3" role="status">
                  <p className="text-sm">
                    Le profil a changé depuis le réglage (fait pour {needs.weightKg.toLocaleString('fr-FR')} kg).
                  </p>
                  <Button type="button" className="min-h-11" variant="outline" onClick={() => onChange(goal, current)}>
                    Mettre à jour les quantités
                  </Button>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}

      {goal && !blocker ? (
        <details className="group/day border-t border-border/70">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-medium [&::-webkit-details-marker]:hidden">
            Ce que le client voit aujourd’hui, après « Enregistrer »
            <ChevronDown aria-hidden className="size-4 transition-transform group-open/day:rotate-180" />
          </summary>
          <ExampleDay goal={goal} needs={adaptedBlocker ? null : needs} />
        </details>
      ) : null}
    </section>
  )
}

/** Ce que les 14 journées apportent vraiment : les recettes ne permettent pas toujours d'atteindre la cible. */
function Result({ needs }: { needs: SavedDayNeeds }) {
  const { kcal, protein, weightKg } = needs
  const days = useMemo(
    () => Array.from({ length: DAYS }, (_, day) => adaptedDay(exampleDay(day).map(({ recipe }) => recipe), { kcal, protein }).total),
    [kcal, protein],
  )
  const range = (key: 'kcal' | 'protein', step: number) => {
    const values = days.map((day) => Math.round(day[key] / step) * step)
    return `${Math.min(...values).toLocaleString('fr-FR')} à ${Math.max(...values).toLocaleString('fr-FR')}`
  }
  const short = days.filter((day) => day.protein < protein * 0.9).length

  return (
    <div className="rounded-lg bg-muted p-3 text-sm" role="status">
      <p>
        Visé pour {weightKg.toLocaleString('fr-FR')} kg : environ <strong>{kcal.toLocaleString('fr-FR')} kcal</strong> et{' '}
        <strong>{protein} g de protéines</strong> par jour.
      </p>
      <p className="mt-1">
        Apporté selon les jours : {range('kcal', 50)} kcal, {range('protein', 5)} g de protéines.
      </p>
      {short > 0 ? (
        <p className="mt-1">
          {short} jour{short > 1 ? 's' : ''} sur {DAYS} reste{short > 1 ? 'nt' : ''} nettement sous les protéines visées, pour garder
          des portions et des calories raisonnables.
        </p>
      ) : null}
      <p className="mt-1 text-muted-foreground">
        Estimation, à ajuster selon le poids sur 2 à 4 semaines. Le client voit les quantités, pas ces chiffres.
      </p>
    </div>
  )
}

interface Choice {
  label: string
  pressed: boolean
  disabled?: boolean
  onClick: () => void
}

function Choices({ label, options }: { label: string; options: Choice[] }) {
  return (
    <div role="group" aria-label={label} className={cn('grid gap-2', options.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
      {options.map((option) => (
        <button
          key={option.label}
          type="button"
          aria-pressed={option.pressed}
          disabled={option.disabled}
          onClick={option.onClick}
          className={cn(
            'min-h-11 rounded-lg border px-3 text-sm font-medium transition-colors disabled:opacity-50',
            option.pressed ? 'border-primary bg-primary/10' : 'border-border enabled:hover:border-primary/60',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
