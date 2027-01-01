import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { FieldCard, type CardField } from '@/components/admin/FieldCard'
import { FoodCatalogDialog } from '@/components/admin/library/FoodCatalogDialog'
import { FoodFixesDialog } from '@/components/admin/library/FoodFixesDialog'
import { RawFoodsDialog } from '@/components/admin/library/RawFoodsDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { checkFoods, energyKcal, foodBasis, foodGrams, matchesFood, missingFoods, rawFoodIndexes, type LibraryFood } from '@/lib/foods'

const PAGE_SIZE = 30

const FIELDS: CardField<keyof LibraryFood>[] = [
  { key: 'name', label: 'Nom', span: 'col-span-6 sm:col-span-3' },
  { key: 'category', label: 'Catégorie', span: 'col-span-6 sm:col-span-3' },
  { key: 'protein', label: 'Protéines (g)', span: 'col-span-3 sm:col-span-2', type: 'number' },
  { key: 'carbs', label: 'Glucides (g)', span: 'col-span-3 sm:col-span-2', type: 'number' },
  { key: 'fat', label: 'Lipides (g)', span: 'col-span-3 sm:col-span-2', type: 'number' },
  { key: 'fiber', label: 'Fibres (g)', span: 'col-span-3', type: 'number' },
  { key: 'kcal', label: 'Calories (kcal)', span: 'col-span-6 sm:col-span-3', type: 'number' },
]

const emptyFood: LibraryFood = { name: '', category: '', protein: 0, carbs: 0, fat: 0, fiber: 0, kcal: 0 }

interface FoodsCardProps {
  foods: LibraryFood[]
  onChange: (foods: LibraryFood[]) => void
}

export function FoodsCard({ foods, onChange }: FoodsCardProps) {
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [dialog, setDialog] = useState<'catalog' | 'fixes' | 'raw' | null>(null)

  // L'annulation d'une suppression peut arriver après d'autres modifications : repartir de la liste actuelle.
  const latest = useRef(foods)
  useEffect(() => {
    latest.current = foods
  }, [foods])

  const missing = useMemo(() => missingFoods(foods), [foods])
  const rawCount = useMemo(() => {
    const { known, unknown } = rawFoodIndexes(foods)
    return known.length + unknown.length
  }, [foods])
  const issues = useMemo(() => checkFoods(foods), [foods])

  // La fiche ouverte reste affichée même si sa modification ne correspond plus à la recherche.
  const matches = foods
    .map((food, index) => ({ food, index }))
    .filter(({ food, index }) => index === openIndex || matchesFood(food, query))
  const visible = matches.filter(({ index }, position) => position < limit || index === openIndex)

  function openDialog(next: 'catalog' | 'fixes' | 'raw') {
    // Sur téléphone, un message encore affiché couvrirait les boutons de la fenêtre.
    toast.dismiss()
    setDialog(next)
  }

  function addEmpty() {
    setQuery('')
    setLimit(PAGE_SIZE)
    onChange([{ ...emptyFood }, ...foods])
    setOpenIndex(0)
  }

  function change(index: number, key: keyof LibraryFood, value: string) {
    const next = key === 'name' || key === 'category' ? value : Number(value)
    onChange(foods.map((food, i) => (i === index ? { ...food, [key]: next } : food)))
  }

  function remove(index: number) {
    const removed = foods[index]
    onChange(foods.filter((_, i) => i !== index))
    setOpenIndex(null)
    toast.success(`« ${removed.name || 'Aliment sans nom'} » supprimé.`, {
      action: {
        label: 'Annuler',
        onClick: () => {
          setOpenIndex(null)
          const list = latest.current
          onChange([...list.slice(0, index), removed, ...list.slice(index)])
        },
      },
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Aliments ({foods.length})</CardTitle>
        <p className="text-sm text-muted-foreground">
          Valeurs pour 100 g, sauf si le nom indique un autre poids ou une portion.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button variant="outline" className="h-11" onClick={addEmpty}>
            + Aliment
          </Button>
          {rawCount > 0 ? (
            <Button variant="outline" className="h-11" onClick={() => openDialog('raw')}>
              Retirer les aliments crus ({rawCount})
            </Button>
          ) : null}
          {issues.length > 0 ? (
            <Button variant="outline" className="h-11" onClick={() => openDialog('fixes')}>
              Voir les valeurs à vérifier ({issues.length})
            </Button>
          ) : null}
          {missing.length > 0 ? (
            <Button variant="outline" className="h-11" onClick={() => openDialog('catalog')}>
              Voir les aliments proposés ({missing.length})
            </Button>
          ) : null}
        </div>

        {foods.length > 0 ? (
          <Input
            type="search"
            className="h-11"
            aria-label="Rechercher un aliment"
            placeholder="Nom ou catégorie"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setLimit(PAGE_SIZE)
            }}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            Aucun aliment enregistré. Ouvrez « Voir les aliments proposés » pour remplir votre bibliothèque.
          </p>
        )}

        <ul className="flex flex-col gap-2">
          {visible.map(({ food, index }) =>
            index === openIndex ? (
              <FieldCard
                key={index}
                title={food.name || 'Nouvel aliment'}
                actions={
                  <Button variant="outline" className="h-11" onClick={() => setOpenIndex(null)}>
                    Fermer
                  </Button>
                }
                footer={
                  <>
                    <p className="mt-3 text-xs text-muted-foreground">
                      Valeurs {foodGrams(food.name) === null ? 'pour la portion' : `pour ${foodGrams(food.name)} g`}. Glucides sans les
                      fibres, comme sur l’étiquette. Avec ces macros : environ {Math.round(energyKcal(food))} kcal.
                    </p>
                    <Button variant="destructive" className="mt-3 h-11" onClick={() => remove(index)}>
                      <Trash2 /> Supprimer cet aliment
                    </Button>
                  </>
                }
                fields={FIELDS}
                values={{ ...food, fiber: food.fiber ?? 0 }}
                onChange={(key, value) => change(index, key, value)}
              />
            ) : (
              <li key={index}>
                <button
                  type="button"
                  aria-expanded={false}
                  onClick={() => setOpenIndex(index)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-border/70 px-3 py-2.5 text-left transition-colors hover:bg-muted"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{food.name || 'Aliment sans nom'}</span>
                    <span className="block text-xs text-muted-foreground">{food.category}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-medium">{Math.round(food.kcal)} kcal</span>
                    <span className="block text-xs text-muted-foreground">{foodBasis(food.name)}</span>
                  </span>
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                </button>
              </li>
            ),
          )}
        </ul>
        {foods.length > 0 && matches.length === 0 ? <p className="text-muted-foreground">Aucun aliment trouvé.</p> : null}
        {matches.length > limit ? (
          <Button variant="outline" className="h-11" onClick={() => setLimit(limit + PAGE_SIZE)}>
            Afficher plus ({matches.length - limit} restants)
          </Button>
        ) : null}
      </CardContent>

      {dialog === 'catalog' ? (
        <FoodCatalogDialog
          foods={missing}
          onClose={() => setDialog(null)}
          onAdd={(added) => {
            onChange([...foods, ...added])
            setDialog(null)
            toast.success(
              `${added.length > 1 ? `${added.length} aliments ajoutés` : 'Aliment ajouté'}. Cliquez sur « Enregistrer » pour garder ce changement.`,
            )
          }}
        />
      ) : null}
      {dialog === 'raw' ? (
        <RawFoodsDialog
          foods={foods}
          onClose={() => setDialog(null)}
          onApply={(next, count) => {
            onChange(next)
            setDialog(null)
            setOpenIndex(null)
            toast.success(
              `${count > 1 ? `${count} aliments crus retirés` : 'Aliment cru retiré'}. Cliquez sur « Enregistrer » pour garder ce changement.`,
            )
          }}
        />
      ) : null}
      {dialog === 'fixes' ? (
        <FoodFixesDialog
          foods={foods}
          issues={issues}
          onClose={() => setDialog(null)}
          onApply={(chosen) => {
            const fixes = new Map(chosen.map(({ index, suggestion }) => [index, suggestion]))
            onChange(foods.map((food, index) => ({ ...food, ...fixes.get(index) })))
            setDialog(null)
            toast.success('Corrections appliquées. Cliquez sur « Enregistrer » pour les garder.')
          }}
        />
      ) : null}
    </Card>
  )
}
