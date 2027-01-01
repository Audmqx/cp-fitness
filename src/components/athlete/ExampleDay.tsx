import { ChevronDown, Clock } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { adaptedDay, type DayNeeds } from '@/lib/meal-portions'
import { dayNumber, exampleDay, MEAL_GOALS, recipeView, type MealGoal } from '@/lib/meals'

/** Journée type du jour, en lecture seule. Le coach choisit l'objectif et, s'il le veut, des quantités adaptées (`needs`). `open` déplie les ingrédients. */
export function ExampleDay({ goal, needs, open }: { goal: MealGoal; needs?: DayNeeds | null; open?: boolean }) {
  const day = exampleDay(dayNumber(new Date()))
  const recipes = day.map(({ recipe }) => recipe)
  const meals = needs ? adaptedDay(recipes, needs).views : recipes.map((recipe) => recipeView(recipe, goal))

  return (
    <section className="flex max-w-4xl flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold">Exemple de journée type</h2>
        <p className="mt-1 text-sm text-muted-foreground">{MEAL_GOALS[goal]}. Un nouvel exemple chaque jour.</p>
      </div>

      <div className="flex flex-col gap-2 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
        <p>
          <span className="font-medium">
            {needs
              ? 'Un exemple, avec des quantités estimées d’après votre profil et les réglages de votre coach.'
              : 'Un exemple général, le même pour tous ceux qui ont cet objectif, non calculé pour vous.'}
          </span>{' '}
          Pour vous inspirer, sans obligation ni résultat garanti. Votre coach est éducateur sportif, pas diététicien.
        </p>
        <p>
          Allergie, maladie, traitement, grossesse, allaitement, trouble alimentaire actuel ou passé, poids bas : ne le suivez pas
          sans l’avis de votre médecin ou d’un diététicien, et prévenez votre coach. Réservé aux adultes.
        </p>
      </div>

      <p className="text-sm text-muted-foreground">
        Allergènes : liste indicative, sans garantie, lisez toujours les étiquettes.
      </p>

      <div className="grid items-start gap-2 md:grid-cols-2">
        {meals.map(({ title, time, ingredients, steps, allergens }, index) => {
          const { slot } = day[index]
          return (
            <Card key={slot}>
              <CardHeader>
                <p className="text-xs font-medium text-primary">{slot}</p>
                <CardTitle>{title}</CardTitle>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock aria-hidden className="size-3.5" />
                  {time}
                </p>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <p className="text-sm font-medium">
                  {allergens.length > 0 ? `Allergènes repérés : ${allergens.join(', ')}.` : 'Aucun allergène repéré dans notre liste.'}
                </p>
                <details open={open} className="group border-t border-border/70">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-medium [&::-webkit-details-marker]:hidden">
                    Ingrédients et préparation
                    <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
                  </summary>
                  <ul className="flex flex-col gap-1.5 text-sm">
                    {ingredients.map(({ name, quantity }) => (
                      <li key={name} className="flex justify-between gap-4">
                        <span>{name}</span>
                        <span className="shrink-0 text-right font-medium">{quantity}</span>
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
        })}
      </div>

      <p className="text-sm text-muted-foreground">
        {needs ? 'Quantités estimées, pas une ration à suivre au gramme près' : 'Quantités pour un adulte de gabarit moyen'}. Poids
        crus sauf conserves : servez-vous plus ou moins selon votre faim.
      </p>
      <p className="text-sm text-muted-foreground">
        En cuisine : lavez mains, fruits et légumes. Une planche et un couteau pour la viande et le poisson crus, d’autres pour le
        reste. Ne rincez pas la volaille. Restes, riz et pâtes compris : au réfrigérateur dans les 2 h, à manger en moins de
        3 jours. Épices et herbes à volonté, sel avec modération.
      </p>
    </section>
  )
}
