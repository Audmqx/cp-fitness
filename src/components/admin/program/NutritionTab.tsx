import { useState } from 'react'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { FoodLibraryPicker } from '@/components/admin/program/FoodLibraryPicker'
import { HealthConsentGate } from '@/components/admin/program/HealthConsentGate'
import { mealKcal } from '@/lib/foods'
import { calculateBmr, calculateMacros, energyBlocker, energyTargets, napMultiplier } from '@/lib/protocols'

type Nutrition = ProgramData['nutrition']
type Meal = Nutrition['meals'][number]
type MealItem = Meal['items'][number]
type Supplement = Nutrition['supplements'][number]

interface NutritionTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

const MACROS = [
  { key: 'kcal', label: 'Calories (kcal)' },
  { key: 'protein', label: 'Protéines (g)' },
  { key: 'carbs', label: 'Glucides (g)' },
  { key: 'fat', label: 'Lipides (g)' },
  { key: 'fiber', label: 'Fibres (g)' },
] as const

const ITEM_MACROS = [
  { key: 'protein', label: 'Prot. (g)' },
  { key: 'carbs', label: 'Gluc. (g)' },
  { key: 'fat', label: 'Lip. (g)' },
  { key: 'fiber', label: 'Fibres (g)' },
] as const

const GOALS = [
  { id: 'maintenance', label: 'Maintien' },
  { id: 'deficit', label: 'Perte de poids' },
  { id: 'surplus', label: 'Prise de masse' },
] as const

type Goal = (typeof GOALS)[number]['id']

export function NutritionTab({ client, program, onChange }: NutritionTabProps) {
  const nutrition = program.nutrition

  function update(patch: Partial<Nutrition>) {
    onChange({ nutrition: { ...nutrition, ...patch } })
  }

  function updateMeal(index: number, patch: Partial<Meal>) {
    update({ meals: nutrition.meals.map((meal, i) => (i === index ? { ...meal, ...patch } : meal)) })
  }

  function updateMealItem(mealIndex: number, itemIndex: number, patch: Partial<MealItem>) {
    const meal = nutrition.meals[mealIndex]
    updateMeal(mealIndex, { items: meal.items.map((item, i) => (i === itemIndex ? { ...item, ...patch } : item)) })
  }

  function updateSupplement(index: number, patch: Partial<Supplement>) {
    update({ supplements: nutrition.supplements.map((supplement, i) => (i === index ? { ...supplement, ...patch } : supplement)) })
  }

  const [pickerMeal, setPickerMeal] = useState<number | null>(null)
  const dayKcal = nutrition.meals.reduce((total, meal) => total + mealKcal(meal.items), 0)

  const [goal, setGoal] = useState<Goal>('maintenance')

  const weightKg = client.weightKg ?? 0
  const profile = {
    weightKg,
    heightCm: client.heightCm ?? 0,
    age: client.age ?? 0,
    sex: client.sex ?? '',
    healthTags: program.healthAnamnesis.tags,
  }
  const locked = client.healthConsent.status !== 'granted'
  const blocker = locked ? 'Disponible après l’accord santé du client, car le poids et la taille sont nécessaires.' : energyBlocker(profile)
  const targets = energyTargets(
    locked ? null : calculateBmr(profile),
    napMultiplier(program.metabolism.activityPro, program.metabolism.activitySport, program.metabolism.activityNeat),
  )

  const filled = MACROS.some(({ key }) => nutrition.macros[key] > 0)

  function handleFillMacros() {
    if (!targets) return
    if (filled && !window.confirm('Remplacer les objectifs du jour déjà notés ?')) return
    update({ macros: calculateMacros(targets[goal], weightKg) })
    toast.success('Objectifs remplis. Ils seront visibles par le client si vous enregistrez.')
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
        <p className="font-medium">Des repères, pas un régime</p>
        <ul className="mt-1 flex list-disc flex-col gap-1 pl-4 text-muted-foreground">
          <li>
            Dès que vous cliquez sur Enregistrer, le client voit les objectifs, les règles et les compléments. Pour les repas
            nouveaux ou modifiés, le site vous demande d’abord. Avant l’avis d’un juriste, n’enregistrez et
            n’envoyez (PDF compris) ni repas personnalisé, ni objectif chiffré, ni dose de complément : le conseil nutritionnel
            habituel peut relever du métier de diététicien.
          </li>
          <li>
            Allergie, maladie (des reins par exemple), traitement, grossesse, allaitement ou trouble alimentaire : orientez le
            client vers son médecin ou un diététicien.
          </li>
          <li>Le site ne vérifie pas les allergies. Si aucun problème de santé n’est noté, posez quand même la question.</li>
        </ul>
      </section>

      <section className="rounded-lg border border-dashed p-3">
        <h3 className="mb-2 text-sm font-semibold">Repères de calories</h3>
        {targets ? (
          <>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex w-full flex-col gap-1.5 sm:w-72">
                <Label htmlFor="calorie-goal">Objectif</Label>
                <Select value={goal} onValueChange={(value) => setGoal(value as Goal)}>
                  <SelectTrigger id="calorie-goal" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GOALS.map(({ id, label }) => (
                      <SelectItem key={id} value={id}>
                        {label} : {targets[id]} kcal
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="button" onClick={handleFillMacros}>
                Remplir les objectifs du jour
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Estimation pour un adulte en bonne santé, à ajuster.
              {goal === 'deficit' && targets.deficitLimited
                ? ' Le déficit est réduit pour ne pas descendre sous le métabolisme de base.'
                : ''}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {blocker} Ce calcul utilise le profil enregistré.
            {filled ? ' Des objectifs sont déjà notés plus bas : à retirer ou à faire valider.' : ''}
          </p>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Objectifs du jour</h3>
        <HealthConsentGate
          consent={client.healthConsent}
          lockedText="Les calories et macros se calculent avec le poids : saisie possible après l’accord du client dans son espace."
        >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {MACROS.map(({ key, label }) => (
            <div key={key} className="flex flex-col gap-1.5">
              <Label htmlFor={`macro-${key}`}>{label}</Label>
              <Input
                id={`macro-${key}`}
                min={0}
                type="number"
                value={nutrition.macros[key]}
                onChange={(event) => update({ macros: { ...nutrition.macros, [key]: Number(event.target.value) } })}
              />
            </div>
          ))}
        </div>
        </HealthConsentGate>
      </section>

      <section>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 className="text-sm font-semibold">Repas</h3>
          {dayKcal > 0 ? <p className="text-sm font-medium">Total des repas : environ {dayKcal} kcal</p> : null}
        </div>
        <p className="mb-3 text-xs text-muted-foreground">
          Total calculé avec les macros, pour vous seul : il n’est ni dans l’espace du client, ni dans le PDF. Les aliments et
          leurs macros, eux, sont visibles par le client si vous choisissez de lui montrer les repas.
        </p>
        <div className="flex flex-col gap-4">
          {nutrition.meals.map((meal, mealIndex) => (
            <div key={mealIndex} className="rounded-lg border p-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Nom</Label>
                  <Input value={meal.name} onChange={(event) => updateMeal(mealIndex, { name: event.target.value })} />
                </div>
                <div className="flex basis-full flex-col sm:flex-1 sm:basis-0 gap-1.5">
                  <Label>Recette</Label>
                  <Input value={meal.recipe} onChange={(event) => updateMeal(mealIndex, { recipe: event.target.value })} />
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => update({ meals: nutrition.meals.filter((_, i) => i !== mealIndex) })}
                >
                  Supprimer
                </Button>
              </div>
              <div className="mt-3 flex flex-col gap-2">
                {meal.items.map((item, itemIndex) => (
                  <div key={itemIndex} className="flex flex-wrap items-end gap-2">
                    <Input
                      className="basis-full sm:flex-1 sm:basis-0"
                      aria-label="Aliment"
                      placeholder="Aliment"
                      value={item.name}
                      onChange={(event) => updateMealItem(mealIndex, itemIndex, { name: event.target.value })}
                    />
                    {ITEM_MACROS.map(({ key, label }) => (
                      <label key={key} className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted-foreground sm:w-20 sm:flex-none">
                        {label}
                        <Input
                          className="px-1.5 text-foreground sm:px-2.5"
                          type="number"
                          min={0}
                          value={item[key]}
                          onChange={(event) => updateMealItem(mealIndex, itemIndex, { [key]: Number(event.target.value) })}
                        />
                      </label>
                    ))}
                    <Button
                      aria-label="Supprimer"
                      variant="destructive"
                      size="icon-sm"
                      onClick={() => updateMeal(mealIndex, { items: meal.items.filter((_, i) => i !== itemIndex) })}
                    >
                      <X />
                    </Button>
                  </div>
                ))}
                <div className="flex flex-wrap items-center gap-2">
                  <Button className="h-11" variant="outline" onClick={() => setPickerMeal(mealIndex)}>
                    Choisir dans la bibliothèque
                  </Button>
                  <Button
                    variant="outline"
                    className="h-11"
                    onClick={() => updateMeal(mealIndex, { items: [...meal.items, { name: '', protein: 0, carbs: 0, fat: 0, fiber: 0 }] })}
                  >
                    + Aliment
                  </Button>
                  {meal.items.length > 0 ? (
                    <p className="ml-auto text-sm font-semibold text-primary">Total du plat : environ {mealKcal(meal.items)} kcal</p>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
          <Button
            variant="outline"
            onClick={() => update({ meals: [...nutrition.meals, { name: '', recipe: '', items: [] }] })}
            className="self-start"
          >
            + Ajouter un repas
          </Button>
          {pickerMeal !== null && nutrition.meals[pickerMeal] ? (
            <FoodLibraryPicker
              mealTotal={mealKcal(nutrition.meals[pickerMeal].items)}
              onAdd={(item) => updateMeal(pickerMeal, { items: [...nutrition.meals[pickerMeal].items, item] })}
              onClose={() => setPickerMeal(null)}
            />
          ) : null}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Règles</h3>
        <div className="flex flex-col gap-2">
          {nutrition.rules.map((rule, index) => (
            <div key={index} className="flex items-center gap-2">
              <Textarea
                value={rule}
                onChange={(event) => update({ rules: nutrition.rules.map((r, i) => (i === index ? event.target.value : r)) })}
                className="min-h-9"
              />
              <Button
                aria-label="Supprimer"
                variant="destructive"
                size="icon-sm"
                onClick={() => update({ rules: nutrition.rules.filter((_, i) => i !== index) })}
              >
                <X />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => update({ rules: [...nutrition.rules, ''] })} className="self-start">
            + Règle
          </Button>
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Compléments</h3>
        <div className="flex flex-col gap-2">
          {nutrition.supplements.map((supplement, index) => (
            <div key={index} className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
              <Input
                className="flex-1"
                placeholder="Nom"
                value={supplement.name}
                onChange={(event) => updateSupplement(index, { name: event.target.value })}
              />
              <Input
                className="w-28"
                placeholder="Dose"
                value={supplement.dose}
                onChange={(event) => updateSupplement(index, { dose: event.target.value })}
              />
              <Input
                className="w-32"
                placeholder="Moment"
                value={supplement.timing}
                onChange={(event) => updateSupplement(index, { timing: event.target.value })}
              />
              <Input
                className="flex-1"
                placeholder="Note"
                value={supplement.note}
                onChange={(event) => updateSupplement(index, { note: event.target.value })}
              />
              <Button
                aria-label="Supprimer"
                variant="destructive"
                size="icon-sm"
                onClick={() => update({ supplements: nutrition.supplements.filter((_, i) => i !== index) })}
              >
                <X />
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => update({ supplements: [...nutrition.supplements, { name: '', dose: '', timing: '', note: '' }] })}
            className="self-start"
          >
            + Complément
          </Button>
        </div>
      </section>
    </div>
  )
}
