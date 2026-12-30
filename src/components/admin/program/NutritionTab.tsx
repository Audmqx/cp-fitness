import { useMemo, useState } from 'react'
import { Utensils, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { generateMealPlan } from '@/lib/meal-generator'
import { calculateBmr, napMultiplier } from '@/lib/protocols'

type Nutrition = ProgramData['nutrition']
type Meal = Nutrition['meals'][number]
type MealItem = Meal['items'][number]
type Supplement = Nutrition['supplements'][number]

interface NutritionTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

const MACRO_KEYS = ['kcal', 'protein', 'carbs', 'fat', 'fiber'] as const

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

  const [kcalMode, setKcalMode] = useState<'det' | 'def' | 'sur' | 'manual'>('det')
  const [manualKcal, setManualKcal] = useState('')

  const napX = napMultiplier(program.metabolism.activityPro, program.metabolism.activitySport, program.metabolism.activityNeat)
  const bmr = useMemo(
    () => calculateBmr(client.weightKg ?? 0, client.heightCm ?? 0, client.age ?? 0, client.sex ?? ''),
    [client.weightKg, client.heightCm, client.age, client.sex],
  )
  const det = bmr !== null ? Math.round(bmr * napX) : null
  const targetKcal =
    kcalMode === 'det' ? det : kcalMode === 'def' ? (det !== null ? det - 500 : null) : kcalMode === 'sur' ? (det !== null ? det + 300 : null) : Number(manualKcal) || null

  function handleGenerate() {
    if (!targetKcal) {
      toast.error('Définissez d’abord les kcal via Entretien / Déficit / Surplus / Manuel.')
      return
    }
    const weightKg = client.weightKg ?? 0
    if (weightKg < 30 || weightKg > 300) {
      toast.error(`Vérifiez le poids du client (valeur aberrante : ${weightKg} kg).`)
      return
    }
    const heightCm = client.heightCm ?? 0
    if (heightCm < 100 || heightCm > 230) {
      toast.error(`Vérifiez la taille du client (valeur aberrante : ${heightCm} cm).`)
      return
    }
    const result = generateMealPlan({
      targetKcal,
      weightKg,
      diet: program.nutritionAnamnesis.diet,
      allergies: program.nutritionAnamnesis.allergies,
      aversions: program.nutritionAnamnesis.aversions,
      maintenanceKcal: det,
      mealNames: nutrition.meals.map((meal) => meal.name),
    })
    update({ macros: result.macros, meals: result.meals })
    toast.success('Plan de repas régénéré.')
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border border-dashed p-3">
        <h3 className="mb-2 text-sm font-semibold">Génération automatique du plan de repas</h3>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Kcal cible</Label>
            <Select value={kcalMode} onValueChange={(value) => setKcalMode(value as typeof kcalMode)}>
              <SelectTrigger className="w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="det">Entretien{det !== null ? ` — ${det} kcal` : ''}</SelectItem>
                <SelectItem value="def">Déficit -500{det !== null ? ` — ${det - 500} kcal` : ''}</SelectItem>
                <SelectItem value="sur">Surplus +300{det !== null ? ` — ${det + 300} kcal` : ''}</SelectItem>
                <SelectItem value="manual">Manuel</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {kcalMode === 'manual' && (
            <div className="flex flex-col gap-1.5">
              <Label>Kcal manuel</Label>
              <Input type="number" className="w-32" value={manualKcal} onChange={(event) => setManualKcal(event.target.value)} />
            </div>
          )}
          <Button type="button" onClick={handleGenerate}>
            <Utensils />
            Générer / Adapter le plan de repas
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Régénère intégralement les macros et les repas à partir de la cible kcal, du régime, des allergies et des aversions du client.
        </p>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Macros journalières</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {MACRO_KEYS.map((key) => (
            <div key={key} className="flex flex-col gap-1.5">
              <Label className="capitalize">{key}</Label>
              <Input
                type="number"
                value={nutrition.macros[key]}
                onChange={(event) => update({ macros: { ...nutrition.macros, [key]: Number(event.target.value) } })}
              />
            </div>
          ))}
        </div>
      </section>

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
                <div className="flex flex-1 flex-col gap-1.5">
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
                      className="flex-1"
                      placeholder="Aliment"
                      value={item.name}
                      onChange={(event) => updateMealItem(mealIndex, itemIndex, { name: event.target.value })}
                    />
                    <Input
                      className="w-20"
                      type="number"
                      placeholder="P"
                      value={item.protein}
                      onChange={(event) => updateMealItem(mealIndex, itemIndex, { protein: Number(event.target.value) })}
                    />
                    <Input
                      className="w-20"
                      type="number"
                      placeholder="G"
                      value={item.carbs}
                      onChange={(event) => updateMealItem(mealIndex, itemIndex, { carbs: Number(event.target.value) })}
                    />
                    <Input
                      className="w-20"
                      type="number"
                      placeholder="L"
                      value={item.fat}
                      onChange={(event) => updateMealItem(mealIndex, itemIndex, { fat: Number(event.target.value) })}
                    />
                    <Input
                      className="w-20"
                      type="number"
                      placeholder="Fibres"
                      value={item.fiber}
                      onChange={(event) => updateMealItem(mealIndex, itemIndex, { fiber: Number(event.target.value) })}
                    />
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
