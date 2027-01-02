import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { KCAL_STEP, type KcalRange } from '@/lib/meal-portions'
import { MEAL_GOALS, type MealGoal } from '@/lib/meals'
import { NAP_NEAT, NAP_PRO, NAP_SPORT, PROTEIN_PER_KG } from '@/lib/protocols'
import { cn } from '@/lib/utils'

const ACTIVITIES = [
  { key: 'pro', label: 'Travail', options: NAP_PRO },
  { key: 'sport', label: 'Sport', options: NAP_SPORT },
  { key: 'neat', label: 'Reste de la journée', options: NAP_NEAT },
] as const

const GOALS = Object.keys(MEAL_GOALS) as MealGoal[]

export interface Activity {
  pro: string
  sport: string
  neat: string
}

interface EnergySettingProps {
  ranges: Record<MealGoal, KcalRange | null>
  /** Pourquoi un objectif n'a pas de calories. */
  missing: string
  goal: MealGoal | null
  kcal: number | null
  activity: Activity
  proteinPerKg: number
  proteinGrams: number
  water: number | null
  weightKg: number
  medications: string
  /** Problème de santé noté : le maintien s'affiche, aucun objectif ne se choisit. */
  locked: boolean
  onGoal: (goal: MealGoal) => void
  /** Le client a un souci de santé, ou ne sait pas : rien ne doit lui être proposé. */
  onRefuse: (reset: () => void) => void
  onActivity: (activity: Activity) => void
  onProtein: (proteinPerKg: number) => void
  onKcal: (kcal: number) => void
}

/** Calories de maintien, de perte et de prise, toujours visibles. Toucher une case choisit l'objectif du client. */
export function EnergySetting(props: EnergySettingProps) {
  const { ranges, missing, goal, kcal, activity, proteinPerKg, proteinGrams, water, weightKg, medications, locked, onGoal, onRefuse, onActivity, onProtein, onKcal } = props
  const [asked, setAsked] = useState<MealGoal | null>(null)
  const [refused, setRefused] = useState(false)

  return (
    <section aria-labelledby="energy" className="flex flex-col gap-3">
      <h3 id="energy" className="text-sm font-semibold">Calories par jour</h3>
      <div role="group" aria-label="Objectif du client" className="grid gap-2 sm:grid-cols-3">
        {GOALS.map((id) => {
          const range = ranges[id]
          const shown = id === goal && kcal !== null ? kcal : range?.advised
          return (
            <button
              key={id}
              type="button"
              aria-pressed={goal === id}
              disabled={!range || locked}
              onClick={() => {
                setRefused(false)
                setAsked(id === goal ? null : id)
              }}
              className={cn(
                'flex min-h-14 items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors sm:flex-col sm:items-start sm:gap-1',
                goal === id ? 'border-primary bg-accent' : asked === id ? 'border-primary' : 'border-border enabled:hover:border-primary/60',
              )}
            >
              <span className="text-sm font-medium">{MEAL_GOALS[id]}</span>
              {shown ? (
                <span className="text-xl font-bold whitespace-nowrap text-primary">
                  {shown.toLocaleString('fr-FR')} <span className="text-sm font-normal text-muted-foreground">kcal</span>
                </span>
              ) : (
                <span className="text-sm text-muted-foreground">{missing}</span>
              )}
            </button>
          )
        })}
      </div>

      {asked ? (
        <div className="flex flex-col gap-3 rounded-lg border border-primary/40 bg-accent p-4">
          <p className="text-sm font-medium">
            Grossesse, allaitement, trouble alimentaire (même passé), allergie grave, maladie ou traitement ?
          </p>
          {medications ? <p className="text-sm">Traitement noté au profil : {medications}</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              className="min-h-11"
              onClick={() => {
                onGoal(asked)
                setAsked(null)
              }}
            >
              Non
            </Button>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => {
                setAsked(null)
                setRefused(true)
                onRefuse(() => setRefused(false))
              }}>
              Oui ou ne sait pas
            </Button>
          </div>
        </div>
      ) : null}
      {refused ? (
        <p role="status" className="rounded-lg border border-primary/40 bg-accent p-4 text-sm">
          Pas de semaine type dans ce cas : orientez la personne vers son médecin ou un diététicien.
        </p>
      ) : null}

      {goal && kcal !== null && ranges[goal] ? <KcalSetting goal={goal} range={ranges[goal]} kcal={kcal} weightKg={weightKg} onChange={onKcal} /> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {ACTIVITIES.map(({ key, label, options }) => (
          <Choice
            key={key}
            id={`energy-${key}`}
            label={label}
            value={activity[key]}
            options={options.map((option) => ({ id: option.id, label: option.label, sub: option.sub }))}
            onChange={(value) => onActivity({ ...activity, [key]: value })}
          />
        ))}
        {locked ? null : (
        <Choice
          id="energy-protein"
          label="Protéines"
          value={String(proteinPerKg)}
          options={PROTEIN_PER_KG.map((value) => ({ id: String(value), label: `${value.toLocaleString('fr-FR')} g/kg` }))}
          onChange={(value) => onProtein(Number(value))}
        />
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        {locked ? '' : `Protéines : ${proteinGrams} g par jour. `}
        {water ? `Eau : environ ${water.toLocaleString('fr-FR')} L, aliments compris. ` : ''}
        Estimations à 10 % près, à ajuster après 2 à 3 semaines.
      </p>
    </section>
  )
}

interface ChoiceProps {
  id: string
  label: string
  value: string
  options: { id: string; label: string; sub?: string }[]
  onChange: (value: string) => void
}

function Choice({ id, label, value, options, onChange }: ChoiceProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="min-h-11 w-full">
          <SelectValue>{options.find((option) => option.id === value)?.label}</SelectValue>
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
  )
}

/** Environ 7 700 kcal par kg : repère théorique, le poids réel bouge aussi avec l'eau et le muscle. */
const KCAL_PER_KG = 7700

interface KcalSettingProps {
  goal: MealGoal
  range: KcalRange
  kcal: number
  weightKg: number
  onChange: (kcal: number) => void
}

/** Calories en plus ou en moins, pour accélérer ou ralentir. */
function KcalSetting({ goal, range, kcal, weightKg, onChange }: KcalSettingProps) {
  const gap = kcal - range.maintenance
  const kilos = (Math.abs(gap) * 7) / KCAL_PER_KG
  const number = (value: number) => value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
  const faster = goal === 'masse' ? kcal > range.advised : goal === 'perte' && kcal < range.advised

  return (
    <div className="flex flex-col gap-2 rounded-lg border p-3">
      <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Calories visées par jour">
        <Button type="button" variant="outline" className="size-11" aria-label={`Enlever ${KCAL_STEP} kcal`} disabled={kcal <= range.min} onClick={() => onChange(kcal - KCAL_STEP)}>
          <Minus aria-hidden />
        </Button>
        <p className="min-w-28 text-center text-lg font-bold text-primary" aria-live="polite">{kcal.toLocaleString('fr-FR')} kcal</p>
        <Button type="button" variant="outline" className="size-11" aria-label={`Ajouter ${KCAL_STEP} kcal`} disabled={kcal >= range.max} onClick={() => onChange(kcal + KCAL_STEP)}>
          <Plus aria-hidden />
        </Button>
        {kcal !== range.advised ? (
          <Button type="button" variant="ghost" className="min-h-11" onClick={() => onChange(range.advised)}>
            Revenir à {range.advised.toLocaleString('fr-FR')}
          </Button>
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">
        {goal === 'maintien'
          ? 'Poids stable en théorie.'
          : `En théorie, environ ${number(kilos)} kg ${gap > 0 ? 'pris' : 'perdus'} par semaine (${number((kilos * 100) / weightKg)} % du poids).`}
        {kcal <= range.min ? ' Minimum atteint.' : ''}
        {kcal >= range.max ? ' Maximum atteint.' : ''}
        {faster ? (goal === 'masse' ? ' Plus rapide que conseillé : souvent plus de graisse.' : ' Plus rapide que conseillé : plus de fatigue et de risque de perdre du muscle.') : ''}
      </p>
    </div>
  )
}
