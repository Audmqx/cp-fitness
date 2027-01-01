import { useMemo, useState } from 'react'
import { ChevronDown, Minus, Plus, TriangleAlert } from 'lucide-react'
import type { ClientProfile } from '@/api/coachApi'
import { ExampleDay } from '@/components/athlete/ExampleDay'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { adaptedDay, dayNeeds, KCAL_STEP, kcalRange, proteinReferenceKg, type ExampleDaySettings, type KcalRange, type SavedDayNeeds } from '@/lib/meal-portions'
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

/** Le coach choisit la journée type que le client lit dans « Mon parcours », avec des quantités générales ou adaptées. */
export function ExampleDaySetting({ client, healthTags, goal, needs, onChange }: ExampleDaySettingProps) {
  const [adapted, setAdapted] = useState(needs !== null)
  const [settings, setSettings] = useState<ExampleDaySettings>({
    activity: needs?.activity ?? { pro: '', sport: '', neat: '' },
    proteinPerKg: needs?.proteinPerKg ?? 1.8,
    kcalAdjust: needs?.kcalAdjust ?? 0,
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

  const [refused, setRefused] = useState(false)
  const complete = Object.values(settings.activity).every(Boolean)

  const calculate = (nextGoal: MealGoal, next: ExampleDaySettings): SavedDayNeeds | null => {
    const result = adaptedBlocker ? null : dayNeeds(profile, nextGoal, next)
    return result && { ...result, ...next, weightKg: profile.weightKg, heightCm: profile.heightCm }
  }

  /** Une perte de poids impossible à adapter repasse à « Aucune », pour ne pas montrer les quantités générales à la place. */
  function apply(nextGoal: MealGoal | null, nextAdapted: boolean, next: ExampleDaySettings) {
    const result = nextGoal && nextAdapted ? calculate(nextGoal, next) : null
    const impossible = nextGoal !== null && nextAdapted && !adaptedBlocker && Object.values(next.activity).every(Boolean) && !result
    setRefused(impossible)
    setAdapted(nextAdapted)
    setSettings(next)
    onChange(impossible ? null : nextGoal, result)
  }

  const range = goal && adapted && !adaptedBlocker ? kcalRange(profile, goal, settings) : null
  const shownGoal = goal ?? (refused ? 'perte' : null)
  const current = goal && adapted ? calculate(goal, settings) : null
  const outdated = needs !== null && (current?.kcal !== needs.kcal || current?.protein !== needs.protein)
  // Même règle que le serveur (ProgramController) : trop d'écart avec le profil du calcul, quantités générales.
  const drifted = needs !== null && (Math.abs(needs.weightKg - profile.weightKg) > 3 || needs.heightCm !== profile.heightCm)
  const goalBlocker = blocker ?? exampleDayBlocker(profile, 'perte')

  return (
    <section className="flex flex-col gap-3 rounded-lg border p-3">
      <h3 className="text-sm font-semibold">Journée type du client</h3>
      <p className="text-sm text-muted-foreground">
        Quatre repas d’exemple, qui changent chaque jour. Le client les lit dans « Mon parcours » et ne règle rien.
      </p>
      <p className="text-sm font-medium">
        Posez d’abord la question au client. Laissez « Aucune » en cas d’allergie, maladie (des reins surtout), traitement,
        grossesse, allaitement, trouble alimentaire actuel ou passé, ou poids bas.
      </p>
      <Choices
        label="Journée type du client"
        options={GOALS.map(({ id, label }) => ({
          label,
          pressed: goal === id,
          disabled: id !== null && exampleDayBlocker(profile, id) !== null,
          onClick: () => apply(id, adapted, id === goal ? settings : { ...settings, kcalAdjust: 0 }),
        }))}
      />
      {goalBlocker ? (
        <p className="text-sm text-muted-foreground">
          {goalBlocker} {goal && (blocker || goal === 'perte') ? 'Rien n’est montré au client. Choisissez « Aucune », puis enregistrez.' : ''}
        </p>
      ) : null}

      {shownGoal && !blocker ? (
        <div className="flex flex-col gap-3 border-t border-border/70 pt-3">
          <p className="text-sm font-medium">Quantités</p>
          <Choices
            label="Quantités"
            options={[
              { label: 'Générales, les mêmes pour tous', pressed: !adapted, disabled: refused, onClick: () => apply(shownGoal, false, settings) },
              { label: 'Adaptées à ce client', pressed: adapted, disabled: adaptedBlocker !== null && !adapted, onClick: () => apply(shownGoal, true, settings) },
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
                      onValueChange={(value) => apply(shownGoal, true, { ...settings, activity: { ...settings.activity, [key]: value } })}
                    >
                      <SelectTrigger id={`day-${key}`} className="min-h-11 w-full">
                        <SelectValue placeholder="À choisir">
                          {options.find(({ id }) => id === settings.activity[key])?.label}
                        </SelectValue>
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
                    onValueChange={(value) => apply(shownGoal, true, { ...settings, proteinPerKg: Number(value) })}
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
              <p className="text-sm text-muted-foreground">
                1,6 g/kg suffit souvent. Plus haut : surtout pour un pratiquant entraîné. Après 65 ans, conseillez un avis médical
                avant une perte de poids.
              </p>
              {refused ? (
                <p className="text-sm font-medium" role="status">
                  Pas de perte de poids avec ces réglages : les calories passeraient trop bas. Le choix est repassé à « Aucune »,
                  rien n’est montré au client. Ces choix ne sont pas enregistrés : ils s’effacent si vous changez d’onglet.
                </p>
              ) : null}
              {!complete ? (
                <p className="text-sm" role="status">
                  Choisissez les trois niveaux d’activité. En attendant, le client voit les quantités générales.
                  Ces choix ne sont pas enregistrés : ils s’effacent si vous changez d’onglet.
                </p>
              ) : null}
              {goal && range && needs && !outdated ? (
                <KcalSetting
                  goal={goal}
                  range={range}
                  kcal={needs.kcal}
                  weightKg={profile.weightKg}
                  onChange={(kcal) => apply(goal, true, { ...settings, kcalAdjust: kcal - range.advised })}
                />
              ) : null}
              {needs && !outdated ? <Result needs={needs} /> : null}
              {outdated ? (
                <div className="flex flex-wrap items-center gap-3" role="status">
                  <p className="text-sm">
                    Le profil a changé depuis le réglage (fait pour {needs.weightKg.toLocaleString('fr-FR')} kg). Au-delà de 3 kg d’écart, le
                    client voit les quantités générales.
                  </p>
                  <Button type="button" className="min-h-11" variant="outline" onClick={() => apply(shownGoal, true, settings)}>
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
          <ExampleDay goal={goal} needs={adaptedBlocker || drifted ? null : needs} open />
        </details>
      ) : null}
    </section>
  )
}

/** Environ 7 700 kcal par kg : repère théorique, le poids réel bouge aussi avec l'eau et le muscle. */
const KCAL_PER_KG = 7700

const PACE = {
  masse: {
    help: '« + » accélère la prise de masse, « − » la ralentit.',
    fast: 'Plus rapide que le réglage conseillé : souvent plus de graisse, pas forcément plus de muscle.',
  },
  perte: {
    help: '« − » accélère la perte de poids, « + » la ralentit.',
    fast: 'Plus rapide que le réglage conseillé : plus de fatigue, de faim et de risque de perdre du muscle. Reposez la question santé, puis faites le point au bout de 4 semaines. Fatigue marquée ou performances en baisse : revenez au conseillé. Malaise ou règles absentes : arrêtez et orientez vers un médecin.',
  },
}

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
  const perWeek = ((Math.abs(gap) * 7) / KCAL_PER_KG).toLocaleString('fr-FR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })
  const faster = goal === 'masse' ? kcal > range.advised : kcal < range.advised
  const fromAdvised = kcal - range.advised
  const weekShare = ((Math.abs(gap) * 7 * 100) / KCAL_PER_KG / weightKg).toLocaleString('fr-FR', { maximumFractionDigits: 1 })

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Calories visées par jour</p>
      <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Calories visées par jour">
        <Button
          type="button"
          variant="outline"
          className="size-11"
          aria-label={`Enlever ${KCAL_STEP} kcal`}
          disabled={kcal <= range.min}
          onClick={() => onChange(kcal - KCAL_STEP)}
        >
          <Minus aria-hidden />
        </Button>
        <p className="min-w-28 text-center text-lg font-bold text-primary">
          {kcal.toLocaleString('fr-FR')} kcal
        </p>
        <Button
          type="button"
          variant="outline"
          className="size-11"
          aria-label={`Ajouter ${KCAL_STEP} kcal`}
          disabled={kcal >= range.max}
          onClick={() => onChange(kcal + KCAL_STEP)}
        >
          <Plus aria-hidden />
        </Button>
        {kcal !== range.advised ? (
          <Button type="button" variant="ghost" className="min-h-11" onClick={() => onChange(range.advised)}>
            Revenir à {range.advised.toLocaleString('fr-FR')} (conseillé)
          </Button>
        ) : null}
      </div>
      <p className="text-sm">
        {fromAdvised === 0 ? 'Réglage conseillé' : `${fromAdvised > 0 ? '+' : '−'} ${Math.abs(fromAdvised)} kcal par rapport au conseillé`} :{' '}
        {Math.abs(gap)} kcal {gap > 0 ? 'au-dessus' : 'en dessous'} du maintien ({range.maintenance.toLocaleString('fr-FR')}), soit en théorie
        environ {perWeek} kg {gap > 0 ? 'pris' : 'perdus'} par semaine ({weekShare} % du poids), si les quantités sont suivies.
      </p>
      <p className="text-sm text-muted-foreground">
        {PACE[goal].help} {kcal <= range.min ? 'Minimum atteint pour ce client.' : ''}
        {kcal >= range.max ? 'Maximum atteint pour ce client.' : ''}
      </p>
      {faster ? (
        <p className="flex gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            {PACE[goal].fast}
            {gap < -500 ? ' Plus de 500 kcal de déficit : le muscle est nettement moins bien préservé.' : ''}
          </span>
        </p>
      ) : null}
    </div>
  )
}

/** Ce que les 14 journées apportent vraiment : les recettes ne permettent pas toujours d'atteindre la cible. */
function Result({ needs }: { needs: SavedDayNeeds }) {
  const { kcal, protein, weightKg, heightCm } = needs
  const referenceKg = proteinReferenceKg(weightKg, heightCm)
  const days = useMemo(
    () => Array.from({ length: DAYS }, (_, day) => adaptedDay(exampleDay(day).map(({ recipe }) => recipe), { kcal, protein }).total),
    [kcal, protein],
  )
  const range = (key: 'kcal' | 'protein', step: number) => {
    const values = days.map((day) => Math.round(day[key] / step) * step)
    const [low, high] = [Math.min(...values), Math.max(...values)].map((value) => value.toLocaleString('fr-FR'))
    return low === high ? `environ ${low}` : `${low} à ${high}`
  }
  const short = days.filter((day) => day.protein < protein * 0.9).length
  const low = days.filter((day) => day.kcal < kcal * 0.92).length
  const rich = days.filter((day) => day.kcal > kcal * 1.08).length

  return (
    <div className="rounded-lg bg-muted p-3 text-sm" role="status">
      <p>
        Visé pour {weightKg.toLocaleString('fr-FR')} kg : environ <strong>{kcal.toLocaleString('fr-FR')} kcal</strong> et{' '}
        <strong>{protein} g de protéines</strong> par jour
        {referenceKg < Math.round(weightKg) ? ` (protéines calculées sur ${referenceKg} kg, car l’IMC dépasse 30)` : ''}.
      </p>
      <p className="mt-1">
        Apporté selon les jours : {range('kcal', 50)} kcal, {range('protein', 5)} g de protéines.
      </p>
      {short > 0 ? (
        <p className="mt-1">
          Jours nettement sous les protéines visées : {short} sur {DAYS}.
          {short > DAYS / 2 ? ' Ces plats ne permettent pas d’y arriver avec si peu de calories : choisissez moins de g/kg.' : ''}
        </p>
      ) : null}
      {low > 0 ? <p className="mt-1">Jours sous les calories visées de plus de 8 %, car les portions sont plafonnées : {low} sur {DAYS}.</p> : null}
      {rich > 0 ? <p className="mt-1">Jours au-dessus des calories visées de plus de 8 % : {rich} sur {DAYS}.</p> : null}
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
