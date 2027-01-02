import { useMemo, useState, type ReactNode } from 'react'
import { Shuffle, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { EnergySetting, type Activity } from '@/components/admin/program/EnergySetting'
import { WeekMenu } from '@/components/athlete/WeekMenu'
import { adaptedDay, ADVISED_PROTEIN, dayNeeds, kcalRange, type SavedDayNeeds } from '@/lib/meal-portions'
import { buildWeek, choicesFor, dayRecipes, weekLimits, withoutAvoided, type MealWeek } from '@/lib/meal-week'
import { AVOID_GROUPS, exampleDayBlocker, INGREDIENT_NAMES, type MealGoal } from '@/lib/meals'
import { isMinor } from '@/lib/minors'
import { ADVICE, FISH_ADVICE, SUPPLEMENTS, WEIGHING_ADVICE } from '@/lib/nutrition-lists'
import { energyBlocker, HEALTH_TAGS, hydrationLitersPerDay, proteinGramsPerDay } from '@/lib/protocols'
import { cn } from '@/lib/utils'

type Nutrition = ProgramData['nutrition']
type Supplement = Nutrition['supplements'][number]

interface NutritionTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

/** Toute la nutrition du client : calories, aliments à éviter, semaine type, conseils et compléments. */
export function NutritionTab({ client, program, onChange }: NutritionTabProps) {
  const { nutrition, metabolism } = program
  const minor = isMinor(client.age)
  const profile = {
    weightKg: client.weightKg ?? 0,
    heightCm: client.heightCm ?? 0,
    age: client.age ?? 0,
    sex: client.sex ?? '',
    healthTags: program.healthAnamnesis.tags,
  }
  const activity: Activity = { pro: metabolism.activityPro, sport: metabolism.activitySport, neat: metabolism.activityNeat }
  const avoid = program.nutritionAnamnesis?.allergies ?? []
  const goal = nutrition.exampleDay ?? null
  const needs = nutrition.exampleDayNeeds ?? null
  const week = nutrition.week ?? null
  // Gardé à l'écran tant qu'aucune semaine n'existe ; ensuite, dans le dossier.
  const [protein, setProtein] = useState(1.6)
  const proteinPerKg = needs?.proteinPerKg ?? protein

  const blocker =
    client.healthConsent.status !== 'granted' && !minor
      ? 'Les calories et la semaine type s’affichent dès que le client a donné son accord santé dans son espace.'
      : energyBlocker(profile)
  const notedIssue = HEALTH_TAGS.find(({ id }) => id !== 'ortho' && profile.healthTags.includes(id))

  function update(patch: Partial<Nutrition>, others: Partial<ProgramData> = {}) {
    onChange({ ...others, nutrition: { ...nutrition, ...patch } })
  }

  function calculate(nextGoal: MealGoal, settings: { activity?: Activity; proteinPerKg?: number; kcalAdjust?: number }): SavedDayNeeds | null {
    const next = { activity, proteinPerKg, kcalAdjust: needs?.kcalAdjust ?? 0, ...settings }
    const result = dayNeeds(profile, nextGoal, next)
    return result && { ...result, ...next, weightKg: profile.weightKg, heightCm: profile.heightCm }
  }

  function chooseGoal(nextGoal: MealGoal) {
    const next = calculate(nextGoal, { proteinPerKg: ADVISED_PROTEIN[nextGoal], kcalAdjust: 0 })
    if (!next) return
    update({
      exampleDay: nextGoal,
      exampleDayNeeds: next,
      week: week ?? buildWeek(avoid, client.id, next),
      rules: nutrition.rules.length > 0 ? nutrition.rules : ADVICE.filter((rule) => rule !== FISH_ADVICE || !avoid.includes('poissons')),
    })
  }

  /** Recalcule avec de nouveaux réglages. Une perte devenue impossible retire la semaine. */
  function recalculate(settings: Parameters<typeof calculate>[1], others: Partial<ProgramData> = {}) {
    if (!goal || !needs) return onChange(others)
    const next = calculate(goal, settings)
    update(next ? { exampleDayNeeds: next } : { exampleDay: null, exampleDayNeeds: null, week: null }, others)
  }

  function chooseAvoid(next: string[]) {
    const others = { nutritionAnamnesis: { ...program.nutritionAnamnesis, allergies: next } }
    if (!needs) return onChange(others)
    // Un conseil « poisson » n'a plus de sens pour qui n'en mange pas.
    const noFish = !avoid.includes('poissons') && next.includes('poissons')
    const rules = noFish ? nutrition.rules.filter((rule) => rule !== FISH_ADVICE) : nutrition.rules
    update({ rules, week: week ? withoutAvoided(week, next, needs) : buildWeek(next, client.id, needs) }, others)
  }

  const current = goal && needs && !blocker ? calculate(goal, {}) : null
  const outdated = needs !== null && (needs.weightKg !== profile.weightKg || current?.kcal !== needs.kcal || current?.protein !== needs.protein)
  const weekBlocker = blocker ?? (notedIssue ? `Santé notée au profil (${notedIssue.label})` : exampleDayBlocker(profile, goal ?? undefined))
  const ranges = {
    perte: notedIssue ? null : kcalRange(profile, 'perte', { activity }),
    maintien: kcalRange(profile, 'maintien', { activity }),
    masse: notedIssue ? null : kcalRange(profile, 'masse', { activity }),
  }
  const removeWeek = () => update({ exampleDay: null, exampleDayNeeds: null, week: null })

  return (
    <div className="flex flex-col gap-8">
      {blocker ? (
        <p className="text-sm">{blocker}</p>
      ) : (
        <EnergySetting
          key={client.id}
          ranges={ranges}
          missing={
            notedIssue ? 'Voir avec son médecin' : exampleDayBlocker(profile, 'perte') ? 'Non conseillée : poids déjà bas' : 'Non conseillée : calories trop basses'
          }
          goal={goal}
          kcal={needs?.kcal ?? null}
          activity={activity}
          proteinPerKg={proteinPerKg}
          proteinGrams={proteinGramsPerDay(profile.weightKg, profile.heightCm, proteinPerKg)}
          water={hydrationLitersPerDay(profile.weightKg, activity.sport)}
          weightKg={profile.weightKg}
          medications={program.healthAnamnesis.medications.trim()}
          locked={Boolean(notedIssue)}
          onGoal={chooseGoal}
          onActivity={(next) =>
            recalculate({ activity: next }, { metabolism: { activityPro: next.pro, activitySport: next.sport, activityNeat: next.neat } })
          }
          onProtein={(next) => (needs ? recalculate({ proteinPerKg: next }) : setProtein(next))}
          onKcal={(kcal) => goal && ranges[goal] && recalculate({ kcalAdjust: kcal - ranges[goal].advised })}
        />
      )}

      {weekBlocker ? (
        goal || notedIssue ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm">
              {weekBlocker === blocker ? '' : `${weekBlocker.replace(/\.$/, '')}. `}Pas de semaine type pour ce client : rien ne lui est montré.
            </p>
            {goal ? (
              <Button type="button" variant="outline" className="min-h-11" onClick={removeWeek}>
                Retirer la semaine
              </Button>
            ) : null}
          </div>
        ) : null
      ) : (
        <>
          <AvoidSection avoid={avoid} onChange={chooseAvoid} />
          <WeekSection
            goal={goal}
            needs={needs}
            week={week}
            avoid={avoid}
            outdated={outdated}
            onRefresh={() => recalculate({})}
            onWeek={(next) => update({ week: next })}
            onRemove={removeWeek}
          />
        </>
      )}

      <OldMeals meals={nutrition.meals} onChange={(meals) => update({ meals })} />
      <AdviceSection rules={nutrition.rules} minor={minor} onChange={(rules) => update({ rules })} />
      {minor || notedIssue ? null : <SupplementsSection supplements={nutrition.supplements} onChange={(supplements) => update({ supplements })} />}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

/** Case à cocher large, facile à toucher au doigt. */
function Check({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className={cn('flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm', checked ? 'border-primary/60' : 'border-border text-muted-foreground')}>
      <input type="checkbox" checked={checked} onChange={onChange} className="mt-0.5 size-4 shrink-0 accent-primary" />
      <span className="min-w-0 break-words">{children}</span>
    </label>
  )
}

function AvoidSection({ avoid, onChange }: { avoid: string[]; onChange: (avoid: string[]) => void }) {
  const others = avoid.filter((item) => !(item in AVOID_GROUPS))
  const chip = 'flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors'

  return (
    <Section title="Aliments à éviter">
      <div className="flex flex-wrap gap-2">
        {Object.entries(AVOID_GROUPS).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={avoid.includes(id)}
            onClick={() => onChange(avoid.includes(id) ? avoid.filter((item) => item !== id) : [...avoid, id])}
            className={cn(chip, avoid.includes(id) ? 'border-primary bg-accent font-medium' : 'border-border hover:border-primary/60')}
          >
            {label}
          </button>
        ))}
        {others.map((name) => (
          <button
            key={name}
            type="button"
            aria-label={`Ne plus éviter : ${name}`}
            onClick={() => onChange(avoid.filter((item) => item !== name))}
            className={cn(chip, 'border-primary bg-accent font-medium')}
          >
            {name}
            <X aria-hidden className="size-4" />
          </button>
        ))}
        <Select value="" onValueChange={(name) => onChange([...avoid, name])}>
          <SelectTrigger aria-label="Ajouter un aliment à éviter" className="min-h-11 w-full sm:w-56">
            <SelectValue placeholder="+ Aliment pas aimé" />
          </SelectTrigger>
          <SelectContent>
            {INGREDIENT_NAMES.filter((name) => !avoid.includes(name)).map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {avoid.length > 0 ? (
        <p className="text-sm text-muted-foreground">Les plats qui en contiennent sont retirés. Cela ne garantit pas l’absence de traces.</p>
      ) : null}
    </Section>
  )
}

interface WeekSectionProps {
  goal: MealGoal | null
  needs: SavedDayNeeds | null
  week: MealWeek | null
  avoid: string[]
  outdated: boolean
  onRefresh: () => void
  onWeek: (week: MealWeek | null) => void
  onRemove: () => void
}

function WeekSection({ goal, needs, week, avoid, outdated, onRefresh, onWeek, onRemove }: WeekSectionProps) {
  const limits = weekLimits(avoid)
  const targetKcal = needs?.kcal
  const targetProtein = needs?.protein
  const short = useMemo(() => {
    if (!week || !targetKcal || !targetProtein) return 0
    const days = week.days.map((_, day) => dayRecipes(week, day)).flatMap((recipes) => (recipes ? [recipes] : []))
    const totals = days.map((recipes) => adaptedDay(recipes, { kcal: targetKcal, protein: targetProtein }, week.dairy).total)
    return totals.filter(({ kcal, protein }) => protein < targetProtein * 0.9 || Math.abs(kcal / targetKcal - 1) > 0.08).length
  }, [week, targetKcal, targetProtein])

  if (!goal) return <Section title="Semaine type"><p className="text-sm text-muted-foreground">Touchez l’un des trois objectifs ci-dessus : la semaine se remplit toute seule.</p></Section>

  function changeDish(day: number, slot: number, id: string) {
    if (week) onWeek({ ...week, days: week.days.map((dishes, index) => (index === day ? dishes.map((dish, at) => (at === slot ? id : dish)) : dishes)) })
  }

  return (
    <Section title="Semaine type">
      {limits.none.length > 0 ? (
        <p role="status" className="text-sm">
          Aucun plat possible avec ces aliments à éviter ({limits.none.join(', ').toLowerCase()}). Rien n’est montré au client.
        </p>
      ) : null}
      {limits.none.length === 0 && limits.few.length > 0 ? (
        <p className="text-sm">Peu de plats possibles ({limits.few.join(', ').toLowerCase()}) : les mêmes reviennent souvent.</p>
      ) : null}
      {outdated ? (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-lg border border-primary/40 bg-accent p-3">
          <p className="text-sm">Le poids ou le profil a changé depuis le calcul{needs ? ` (${needs.weightKg.toLocaleString('fr-FR')} kg)` : ''}.</p>
          <Button type="button" className="min-h-11" onClick={onRefresh}>
            Mettre à jour les quantités
          </Button>
        </div>
      ) : null}
      {week && needs ? (
        <WeekMenu
          week={week}
          needs={needs}
          showTotals
          renderTitle={(day, slot) => {
            const id = week.days[day][slot]
            return (
              <Select value={id} onValueChange={(next) => changeDish(day, slot, next)}>
                <SelectTrigger aria-label="Changer ce plat" className="h-auto min-h-11 w-full text-left text-base font-medium whitespace-normal *:data-[slot=select-value]:line-clamp-none *:data-[slot=select-value]:block">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {choicesFor(slot, avoid).map((recipe) => (
                    <SelectItem key={recipe.id} value={recipe.id}>
                      {recipe.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )
          }}
        />
      ) : null}
      {short > 0 ? (
        <p className="text-sm text-muted-foreground">
          {short} jour{short > 1 ? 's' : ''} sur 7 loin des calories ou des protéines visées. Changez un plat, touchez « Une autre semaine » ou baissez les protéines.
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {needs && limits.none.length === 0 ? (
          <Button type="button" variant="outline" className="min-h-11" onClick={() => onWeek(buildWeek(avoid, Math.floor(Math.random() * 1e9), needs))}>
            <Shuffle aria-hidden />
            {week ? 'Une autre semaine' : 'Créer la semaine'}
          </Button>
        ) : null}
        {!needs ? (
          <Button type="button" className="min-h-11" onClick={onRemove}>
            Recommencer
          </Button>
        ) : (
          <Button type="button" variant="ghost" className="min-h-11" onClick={onRemove}>
            Retirer la semaine
          </Button>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        Le client voit les plats et les quantités, pas les calories. Exemple pour adulte en bonne santé. Sinon : médecin ou diététicien.
      </p>
    </Section>
  )
}

/** Repas écrits à la main avant la semaine type : encore visibles par le client tant qu'ils ne sont pas retirés. */
function OldMeals({ meals, onChange }: { meals: Nutrition['meals']; onChange: (meals: Nutrition['meals']) => void }) {
  if (meals.length === 0) return null
  return (
    <Section title="Anciens repas écrits à la main">
      <p className="text-sm text-muted-foreground">Le client les voit encore : {meals.map((meal, index) => meal.name || `Repas ${index + 1}`).join(', ')}.</p>
      <Button
        type="button"
        variant="outline"
        className="min-h-11 self-start"
        onClick={() => window.confirm('Retirer tous ces anciens repas ?') && onChange([])}
      >
        Retirer ces repas
      </Button>
    </Section>
  )
}

function AdviceSection({ rules, minor, onChange }: { rules: string[]; minor: boolean; onChange: (rules: string[]) => void }) {
  const [text, setText] = useState('')
  const ready = minor ? ADVICE : [...ADVICE, WEIGHING_ADVICE]
  const own = rules.filter((rule) => rule.trim() && !ready.includes(rule))
  // Toujours dans l'ordre de la liste, les phrases du coach à la fin.
  const save = (chosen: string[], ownRules = own) => onChange([...ready.filter((rule) => chosen.includes(rule)), ...ownRules])
  const all = ADVICE.every((rule) => rules.includes(rule))

  return (
    <Section title="Conseils">
      {all ? null : (
        <Button type="button" variant="outline" className="min-h-11 self-start" onClick={() => save([...rules, ...ADVICE])}>
          Cocher toute la liste
        </Button>
      )}
      <div className="grid gap-2 md:grid-cols-2">
        {ready.map((rule) => (
          <Check key={rule} checked={rules.includes(rule)} onChange={() => save(rules.includes(rule) ? rules.filter((item) => item !== rule) : [...rules, rule])}>
            {rule}
          </Check>
        ))}
        {own.map((rule) => (
          <Check key={rule} checked onChange={() => save(rules, own.filter((item) => item !== rule))}>
            {rule}
          </Check>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (!text.trim() || rules.includes(text.trim())) return
          save(rules, [...own, text.trim()])
          setText('')
        }}
      >
        <Input className="h-11" aria-label="Conseil pour ce client" placeholder="Un conseil pour ce client seulement" value={text} onChange={(event) => setText(event.target.value)} />
        <Button type="submit" variant="outline" className="h-11" disabled={!text.trim()}>
          Ajouter
        </Button>
      </form>
    </Section>
  )
}

const SUPPLEMENT_FIELDS = [
  { key: 'name', label: 'Nom' },
  { key: 'dose', label: 'Dose' },
  { key: 'timing', label: 'Moment' },
  { key: 'note', label: 'Remarque' },
] as const
const EMPTY_SUPPLEMENT: Supplement = { name: '', dose: '', timing: '', note: '' }

function SupplementsSection({ supplements, onChange }: { supplements: Supplement[]; onChange: (supplements: Supplement[]) => void }) {
  const [draft, setDraft] = useState<Supplement | null>(null)
  const same = (a: Supplement, b: Supplement) => a.name === b.name
  const own = supplements.filter((item) => !SUPPLEMENTS.some((ready) => same(ready, item)))

  return (
    <Section title="Compléments (facultatif)">
      <div className="grid gap-2 md:grid-cols-2">
        {[...SUPPLEMENTS, ...own].map((item) => {
          const checked = supplements.some((chosen) => same(chosen, item))
          return (
            <Check key={item.name} checked={checked} onChange={() => onChange(checked ? supplements.filter((chosen) => !same(chosen, item)) : [...supplements, item])}>
              <span className="block font-medium text-foreground">{item.name}</span>
              <span className="block">{[item.dose, item.timing].filter(Boolean).join(', ')}</span>
            </Check>
          )
        })}
      </div>
      {draft ? (
        <form
          className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault()
            const next = { ...draft, name: draft.name.trim() }
            if (!next.name || supplements.some((item) => same(item, next))) return
            onChange([...supplements, next])
            setDraft(null)
          }}
        >
          {SUPPLEMENT_FIELDS.map(({ key, label }) => (
            <div key={key} className="flex flex-col gap-1.5">
              <Label htmlFor={`supplement-${key}`}>{label}</Label>
              <Input id={`supplement-${key}`} className="h-11" required={key === 'name'} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
            </div>
          ))}
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" className="h-11">Ajouter</Button>
            <Button type="button" variant="ghost" className="h-11" onClick={() => setDraft(null)}>Annuler</Button>
          </div>
        </form>
      ) : (
        <Button type="button" variant="outline" className="min-h-11 self-start" onClick={() => setDraft(EMPTY_SUPPLEMENT)}>
          + Autre complément
        </Button>
      )}
    </Section>
  )
}
