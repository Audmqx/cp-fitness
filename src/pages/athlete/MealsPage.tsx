import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Clock, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { anotherIdea, CATALOGUES, dayNumber, ideasOfTheDay, recipeView, type Catalogue, type MealIdea } from '@/lib/meals'
import { cn } from '@/lib/utils'

/** Idées de repas générales. Le choix du catalogue reste dans la page : ni adresse, ni appareil, ni serveur. */
export function MealsPage() {
  const [today, setToday] = useState(() => new Date())
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null)
  const [ideas, setIdeas] = useState<MealIdea[]>([])

  // L'application peut rester ouverte toute la nuit : au retour, on passe aux idées du nouveau jour.
  useEffect(() => {
    function refresh() {
      const now = new Date()
      if (document.visibilityState !== 'visible' || dayNumber(now) === dayNumber(today)) return
      setToday(now)
      if (catalogue) setIdeas(ideasOfTheDay(now, catalogue))
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [today, catalogue])

  function choose(id: Catalogue) {
    if (id === catalogue) return
    setCatalogue(id)
    setIdeas(ideasOfTheDay(today, id))
  }

  function change(index: number) {
    const shown = ideas.map((idea) => idea.recipe)
    setIdeas(ideas.map((idea, i) => (i === index ? { ...idea, recipe: anotherIdea(idea.recipe, shown) } : idea)))
  }

  return (
    <div className="flex max-w-4xl flex-col gap-5 pb-4">
      <div>
        <h1 className="text-xl font-semibold">Idées de repas</h1>
        <p className="mt-1 text-sm text-muted-foreground first-letter:uppercase">
          {today.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}. De nouvelles idées chaque jour.
        </p>
      </div>

      <div className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
        <p className="font-medium">Des idées générales, les mêmes pour tous, réservées aux adultes</p>
        <p className="mt-1">
          Elles sont facultatives. Ce n’est ni un régime, ni un menu fait pour vous, et aucun résultat n’est garanti. Votre coach est éducateur
          sportif, pas diététicien.
        </p>
        <p className="mt-2">
          En cas d’allergie, de maladie, de traitement, de grossesse, d’allaitement ou de trouble
          alimentaire, actuel ou passé, demandez l’avis de votre médecin ou d’un diététicien avant de les utiliser.
        </p>
        <p className="mt-2">
          Moins de 18 ans : n’utilisez pas ces idées, les quantités sont prévues pour des adultes. Parlez-en avec vos
          parents et votre médecin. Si votre
          poids est bas ou si vous maigrissez sans le vouloir, parlez-en à votre médecin et n’utilisez pas les repas légers.
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Quelles idées voulez-vous voir ?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {CATALOGUES.map(({ id, label, hint }) => (
            <button
              key={id}
              type="button"
              aria-pressed={catalogue === id}
              onClick={() => choose(id)}
              className={cn(
                'min-h-14 rounded-lg border px-4 py-2.5 text-left transition-colors',
                catalogue === id ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/60',
              )}
            >
              <span className="block font-medium">{label}</span>
              <span className="block text-xs text-muted-foreground">{hint}</span>
            </button>
          ))}
        </div>
      </fieldset>

      {catalogue ? (
        <>
          <p className="text-sm text-muted-foreground">
            Quantités indicatives pour un adulte, poids crus, sauf conserves égouttées : servez-vous plus ou moins selon votre faim. La collation est
            facultative.
          </p>
          <div className="grid items-start gap-3 md:grid-cols-2">
            {ideas.map((idea, index) => (
              <MealCard key={idea.slot} idea={idea} catalogue={catalogue} onChange={() => change(index)} />
            ))}
          </div>
          <section className="text-sm">
            <h2 className="mb-2 font-semibold">En cuisine</h2>
            <ul className="flex list-disc flex-col gap-1.5 pl-4 text-muted-foreground marker:text-primary">
              <li>Lavez-vous les mains. Gardez une planche et un couteau pour la viande et le poisson crus, d’autres pour le reste.</li>
              <li>Lavez les fruits, les légumes, la salade et les herbes, surtout s’ils sont mangés crus.</li>
              <li>Ne rincez pas la volaille crue. Jetez les œufs fêlés.</li>
              <li>Restes, riz et pâtes compris : au réfrigérateur (4 °C) dans les 2 h, à manger dans les 3 jours.</li>
              <li>Poivre, herbes et épices à volonté, sel avec modération.</li>
              <li>Décongelez au réfrigérateur ou au micro-ondes, jamais sur le plan de travail.</li>
            </ul>
          </section>
        </>
      ) : null}

      <Link to="/recettes" className="inline-flex min-h-11 items-center self-start text-sm text-primary underline underline-offset-4">
        Voir aussi les recettes en vidéo de Charles
      </Link>
    </div>
  )
}

function MealCard({ idea, catalogue, onChange }: { idea: MealIdea; catalogue: Catalogue; onChange: () => void }) {
  const recipe = recipeView(idea.recipe, catalogue)

  return (
    <Card>
      <CardHeader>
        <p className="text-xs font-medium text-primary">{idea.slot}</p>
        <CardTitle aria-live="polite">{recipe.title}</CardTitle>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock aria-hidden className="size-3.5" />
          {recipe.time}
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm">
          {recipe.allergens.length > 0 ? (
            <>
              <span className="font-medium">Allergènes repérés : {recipe.allergens.join(', ')}.</span>{' '}
            </>
          ) : (
            <span className="font-medium">Aucun des 14 allergènes à déclaration obligatoire repéré dans les ingrédients de base. </span>
          )}
          <span className="text-muted-foreground">Liste indicative (marques, traces) : lisez toujours les étiquettes.</span>
        </p>
        {/* La clé referme la recette quand le plat change. */}
        <details key={recipe.title} className="group border-t border-border/70">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-medium [&::-webkit-details-marker]:hidden">
            Ingrédients et préparation
            <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="flex flex-col gap-1.5 text-sm">
            {recipe.ingredients.map(({ name, quantity }) => (
              <li key={name} className="flex justify-between gap-4">
                <span>{name}</span>
                <span className="shrink-0 text-muted-foreground">{quantity}</span>
              </li>
            ))}
          </ul>
          <ol className="mt-4 flex list-decimal flex-col gap-2 pl-4 text-sm marker:text-primary">
            {recipe.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </details>
        <Button variant="outline" className="min-h-11 self-start" onClick={onChange} aria-label={`Une autre idée du même type : ${idea.slot}`}>
          <RefreshCw aria-hidden />
          Une autre idée du même type
        </Button>
      </CardContent>
    </Card>
  )
}
