import { useState, type ReactNode } from 'react'
import { ChevronDown, Clock, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ALLERGENS, dayNumber, exampleDay, recipeView, type Allergen, type DayMeal, type MealGoal } from '@/lib/meals'
import { cn } from '@/lib/utils'

const GOALS: { id: MealGoal; label: string; hint: string }[] = [
  { id: 'perte', label: 'Perte de poids', hint: 'Plus de légumes, portions modérées' },
  { id: 'masse', label: 'Prise de masse', hint: 'Portions plus grandes' },
]

/** Exemples généraux, identiques pour tous. Les choix restent dans la page : ni appareil, ni serveur, ni coach. */
export function ExampleDay() {
  const [goal, setGoal] = useState<MealGoal | null>(null)
  const [turn, setTurn] = useState(() => dayNumber(new Date()))
  const [allergens, setAllergens] = useState<Allergen[]>([])
  const [meat, setMeat] = useState(false)
  const [pork, setPork] = useState(false)
  const avoided = allergens.length + Number(meat) + Number(pork)

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-base font-semibold">Exemple de journée type</h2>

      <div className="flex max-w-4xl flex-col gap-2 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
        <p>
          <span className="font-medium">Des exemples généraux, les mêmes pour tous, non calculés pour vous.</span> Pour vous
          inspirer, sans obligation ni résultat garanti, et sans lien avec les notes de votre coach. Il est éducateur sportif, pas
          diététicien.
        </p>
        <p>
          Allergie, maladie, traitement, grossesse, allaitement ou trouble alimentaire, actuel ou passé : demandez d’abord
          l’avis de votre médecin ou d’un diététicien.
        </p>
        <p>
          Réservé aux adultes. Si votre poids est bas ou si vous maigrissez sans le vouloir, n’utilisez pas la journée « Perte
          de poids » et parlez-en à votre médecin.
        </p>
      </div>

      <fieldset className="max-w-4xl">
        <legend className="mb-2 text-sm font-medium">Choisissez un objectif</legend>
        <div className="grid grid-cols-2 gap-2">
          {GOALS.map(({ id, label, hint }) => (
            <button
              key={id}
              type="button"
              aria-pressed={goal === id}
              onClick={() => setGoal(id)}
              className={cn(
                'min-h-14 rounded-lg border px-3 py-2.5 text-left transition-colors',
                goal === id ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/60',
              )}
            >
              <span className="block font-medium">{label}</span>
              <span className="block text-xs text-muted-foreground">{hint}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Un doute sur votre objectif ? Parlez-en à votre coach.</p>
      </fieldset>

      {goal ? (
        <>
          <details className="group max-w-4xl rounded-lg border border-border px-4">
            <Summary>Écarter des aliments{avoided > 0 ? ` (${avoided})` : ''}</Summary>
            <div className="flex flex-wrap gap-x-5 pb-1">
              <Choice label="Viande et poisson" checked={meat} onChange={setMeat} />
              <Choice label="Porc" checked={pork} onChange={setPork} />
              {ALLERGENS.map((allergen) => (
                <Choice
                  key={allergen}
                  label={allergen[0].toUpperCase() + allergen.slice(1)}
                  checked={allergens.includes(allergen)}
                  onChange={(checked) => setAllergens(checked ? [...allergens, allergen] : allergens.filter((item) => item !== allergen))}
                />
              ))}
            </div>
            <p className="pb-3 text-xs text-muted-foreground">
              Une aide pour trier, pas une garantie. Vos choix ne sont ni enregistrés, ni envoyés : ils s’effacent quand vous quittez cet onglet.
            </p>
          </details>

          <div className="flex max-w-4xl flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Quantités pour un adulte de gabarit moyen, poids crus sauf conserves : servez-vous plus ou moins selon votre faim.
            </p>
            <Button variant="outline" className="min-h-11" onClick={() => setTurn(turn + 1)}>
              <RefreshCw aria-hidden />
              Une autre journée
            </Button>
          </div>

          <div className="grid max-w-4xl items-start gap-2 md:grid-cols-2" aria-live="polite">
            {exampleDay(goal, { allergens, meat, pork }, turn).map((meal) => (
              <MealCard key={`${meal.slot} ${meal.recipe?.title}`} meal={meal} goal={goal} />
            ))}
          </div>

          <p className="max-w-4xl text-xs text-muted-foreground">
            En cuisine : lavez mains, fruits et légumes. Une planche et un couteau pour la viande et le poisson crus, d’autres pour
            le reste. Ne rincez pas la volaille. Restes, riz et pâtes compris : au réfrigérateur dans les 2 h, à manger en moins
            de 3 jours. Épices et herbes à volonté, sel avec modération.
          </p>
        </>
      ) : null}
    </section>
  )
}

function MealCard({ meal, goal }: { meal: DayMeal; goal: MealGoal }) {
  if (!meal.recipe) {
    return (
      <Card>
        <CardHeader>
          <p className="text-xs font-medium text-primary">{meal.slot}</p>
          <p className="text-muted-foreground">Aucun autre exemple ne convient avec les aliments écartés. Composez ce repas librement.</p>
        </CardHeader>
      </Card>
    )
  }
  const { title, time, ingredients, steps, allergens } = recipeView(meal.recipe, goal)

  return (
    <Card>
      <CardHeader>
        <p className="text-xs font-medium text-primary">{meal.slot}</p>
        <CardTitle>{title}</CardTitle>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock aria-hidden className="size-3.5" />
          {time}
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm">
          <span className="font-medium">
            {allergens.length > 0 ? `Allergènes repérés : ${allergens.join(', ')}.` : 'Aucun allergène repéré dans notre liste, sans garantie.'}
          </span>{' '}
          <span className="text-muted-foreground">Selon les marques et les traces : lisez toujours les étiquettes.</span>
        </p>
        <details className="group border-t border-border/70">
          <Summary>Ingrédients et préparation</Summary>
          <ul className="flex flex-col gap-1.5 text-sm">
            {ingredients.map(({ name, quantity }) => (
              <li key={name} className="flex justify-between gap-4">
                <span>{name}</span>
                <span className="shrink-0 text-muted-foreground">{quantity}</span>
              </li>
            ))}
          </ul>
          <ol className="mt-4 flex list-decimal flex-col gap-2 pl-4 text-sm marker:text-primary">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </details>
      </CardContent>
    </Card>
  )
}

function Summary({ children }: { children: ReactNode }) {
  return (
    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-medium [&::-webkit-details-marker]:hidden">
      <span>{children}</span>
      <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
    </summary>
  )
}

function Choice({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm">
      <input type="checkbox" className="size-4 accent-primary" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  )
}
