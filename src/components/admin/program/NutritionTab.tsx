import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { DailyNeeds } from '@/components/admin/program/DailyNeeds'

type Nutrition = ProgramData['nutrition']
type Meal = Nutrition['meals'][number]
type MealItem = Meal['items'][number]
type Supplement = Nutrition['supplements'][number]

interface NutritionTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

const ITEM_MACROS = [
  { key: 'protein', label: 'Prot. (g)' },
  { key: 'carbs', label: 'Gluc. (g)' },
  { key: 'fat', label: 'Lip. (g)' },
  { key: 'fiber', label: 'Fibres (g)' },
] as const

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

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
        <p className="font-medium">Des repères, pas un régime</p>
        <ul className="mt-1 flex list-disc flex-col gap-1 pl-4 text-muted-foreground">
          <li>
            Dès que vous cliquez sur Enregistrer, le client voit les repas, les règles et les compléments. Avant l’avis d’un
            juriste, n’enregistrez et n’envoyez (PDF compris) ni repas personnalisé, ni dose de complément : le conseil
            nutritionnel habituel peut relever du métier de diététicien.
          </li>
          <li>
            Allergie, maladie (des reins par exemple), traitement, grossesse, allaitement ou trouble alimentaire : orientez le
            client vers son médecin ou un diététicien.
          </li>
          <li>Le site ne vérifie pas les allergies. Si aucun problème de santé n’est noté, posez quand même la question.</li>
        </ul>
      </section>

      <DailyNeeds key={client.id} client={client} program={program} />

      <section>
        <h3 className="mb-2 text-sm font-semibold">Repas</h3>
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
                          className="text-foreground"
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
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => updateMeal(mealIndex, { items: [...meal.items, { name: '', protein: 0, carbs: 0, fat: 0, fiber: 0 }] })}
                  className="self-start"
                >
                  + Aliment
                </Button>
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
