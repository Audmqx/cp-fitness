import { useState } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { DailyNeeds } from '@/components/admin/program/DailyNeeds'
import { ExampleDaySetting } from '@/components/admin/program/ExampleDaySetting'
import { FoodLibraryPicker } from '@/components/admin/program/FoodLibraryPicker'
import { mealKcal } from '@/lib/foods'
import { isMinor } from '@/lib/minors'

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

const SUPPLEMENT_FIELDS = [
  { key: 'name', label: 'Nom', className: 'col-span-2 sm:col-span-1' },
  { key: 'dose', label: 'Dose', className: '' },
  { key: 'timing', label: 'Moment', className: '' },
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

  const [pickerMeal, setPickerMeal] = useState<number | null>(null)
  const dayKcal = nutrition.meals.reduce((total, meal) => total + mealKcal(meal.items), 0)

  return (
    <div className="flex flex-col gap-6">
      <DailyNeeds key={client.id} client={client} program={program} />

      <section className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
        <p className="font-medium">Des repères, pas un régime</p>
        <ul className="mt-1 flex list-disc flex-col gap-1 pl-4 text-muted-foreground">
          <li>
            Dès que vous cliquez sur Enregistrer, le client voit les conseils, les compléments et la journée type. Pour les repas nouveaux ou
            modifiés, le site vous demande d’abord. Sans l’accord écrit d’un juriste et de votre assureur, n’enregistrez
            et n’envoyez ni repas personnalisé, ni quantités adaptées, ni dose de complément : le conseil nutritionnel habituel peut relever du métier de diététicien.
          </li>
          <li>
            Allergie, maladie (des reins par exemple), traitement, grossesse, allaitement ou trouble alimentaire : orientez le
            client vers son médecin ou un diététicien.
          </li>
          <li>Le site ne vérifie pas les allergies. Si aucun problème de santé n’est noté, posez quand même la question.</li>
        </ul>
      </section>

      <ExampleDaySetting
        key={`example-${client.id}`}
        client={client}
        healthTags={program.healthAnamnesis.tags}
        goal={nutrition.exampleDay ?? null}
        needs={nutrition.exampleDayNeeds ?? null}
        onChange={(exampleDay, exampleDayNeeds) => update({ exampleDay, exampleDayNeeds })}
      />

      <section>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 className="text-sm font-semibold">Repas</h3>
          {dayKcal > 0 && !isMinor(client.age) ? <p className="text-sm font-medium">Total des repas : environ {dayKcal} kcal</p> : null}
        </div>
        <p className="mb-3 text-xs text-muted-foreground">
          {isMinor(client.age)
            ? 'Client mineur : conseils généraux seulement, pas de repas personnalisé.'
            : 'Total calculé avec les macros, pour vous seul : il n’est pas dans l’espace du client. Les aliments et leurs macros, eux, sont visibles par le client si vous choisissez de lui montrer les repas.'}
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
                  {meal.items.length > 0 && !isMinor(client.age) ? (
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
              mealTotal={isMinor(client.age) ? null : mealKcal(nutrition.meals[pickerMeal].items)}
              onAdd={(item) => updateMeal(pickerMeal, { items: [...nutrition.meals[pickerMeal].items, item] })}
              onClose={() => setPickerMeal(null)}
            />
          ) : null}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Conseils</h3>
        <div className="flex flex-col gap-2">
          {nutrition.rules.map((rule, index) => (
            <div key={index} className="flex items-start gap-2">
              <Textarea
                rows={3}
                aria-label={`Conseil ${index + 1}`}
                placeholder="Ex. : boire régulièrement dans la journée"
                value={rule}
                onChange={(event) => update({ rules: nutrition.rules.map((r, i) => (i === index ? event.target.value : r)) })}
                className="min-h-11 flex-1"
              />
              <Button
                aria-label={`Supprimer le conseil ${index + 1}`}
                variant="destructive"
                className="size-11 shrink-0"
                onClick={() => update({ rules: nutrition.rules.filter((_, i) => i !== index) })}
              >
                <X />
              </Button>
            </div>
          ))}
          <Button variant="outline" className="h-11 self-start" onClick={() => update({ rules: [...nutrition.rules, ''] })}>
            + Conseil
          </Button>
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Compléments</h3>
        {isMinor(client.age) ? (
          <p className="text-sm text-muted-foreground">Client mineur : aucun complément. Ceux déjà notés ne sont pas montrés au client.</p>
        ) : (
        <div className="flex flex-col gap-2">
          {nutrition.supplements.map((supplement, index) => (
            <div key={index} className="flex flex-col gap-3 rounded-lg border p-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {SUPPLEMENT_FIELDS.map(({ key, label, className }) => (
                  <label key={key} className={`flex min-w-0 flex-col gap-1 text-xs text-muted-foreground ${className}`}>
                    {label}
                    <Input
                      className="h-11 text-foreground"
                      value={supplement[key]}
                      onChange={(event) => updateSupplement(index, { [key]: event.target.value })}
                    />
                  </label>
                ))}
                <label className="col-span-full flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
                  Note
                  <Textarea
                    rows={2}
                    className="min-h-11 text-foreground"
                    value={supplement.note}
                    onChange={(event) => updateSupplement(index, { note: event.target.value })}
                  />
                </label>
              </div>
              <Button
                variant="destructive"
                className="h-11 self-end"
                aria-label={`Supprimer le complément ${supplement.name || index + 1}`}
                onClick={() => update({ supplements: nutrition.supplements.filter((_, i) => i !== index) })}
              >
                Supprimer
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            onClick={() => update({ supplements: [...nutrition.supplements, { name: '', dose: '', timing: '', note: '' }] })}
            className="h-11 self-start"
          >
            + Complément
          </Button>
        </div>
        )}
      </section>
    </div>
  )
}
