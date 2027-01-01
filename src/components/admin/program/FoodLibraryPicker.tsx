import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchLibrary } from '@/api/coachApi'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { energyKcal, foodGrams, foodBasis, itemFromFood, matchesFood, type LibraryFood, type MealItem } from '@/lib/foods'
import { cn } from '@/lib/utils'

interface FoodLibraryPickerProps {
  /** Total du plat en cours, mis à jour à chaque ajout. */
  /** null : calories non affichées (client mineur). */
  mealTotal: number | null
  onAdd: (item: MealItem) => void
  onClose: () => void
}

export function FoodLibraryPicker({ mealTotal, onAdd, onClose }: FoodLibraryPickerProps) {
  const [foods, setFoods] = useState<LibraryFood[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<LibraryFood | null>(null)
  const [quantity, setQuantity] = useState('')
  const [added, setAdded] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    fetchLibrary()
      .then((library) => {
        if (!cancelled) setFoods(library.foods.filter((food) => food.name?.trim()).sort((a, b) => a.name.localeCompare(b.name, 'fr')))
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const results = (foods ?? []).filter((food) => matchesFood(food, query))
  const amount = Number(quantity.replace(',', '.'))
  const item = selected && amount > 0 ? itemFromFood(selected, amount) : null
  const unit = selected && foodGrams(selected.name) === null ? 'portions' : 'grammes'

  function select(food: LibraryFood) {
    setSelected(food)
    setQuantity(String(foodGrams(food.name) ?? 1))
    setAdded('')
  }

  function handleAdd() {
    if (!item) return
    onAdd(item)
    setAdded(`${item.name} ajouté.`)
    setSelected(null)
    setQuery('')
    searchRef.current?.focus()
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Choisir un aliment</DialogTitle>
          <DialogDescription>Touchez un aliment, indiquez la quantité, puis ajoutez-le au plat. Pesez-le dans l’état indiqué, cru ou cuit.</DialogDescription>
        </DialogHeader>

        {failed ? <p className="text-sm">Impossible de charger la bibliothèque. Fermez puis réessayez.</p> : null}
        {!foods && !failed ? <p className="text-sm text-muted-foreground">Chargement...</p> : null}
        {foods?.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Votre bibliothèque ne contient aucun aliment. Ouvrez la page{' '}
            <Link to="/admin/library" target="_blank" className="text-primary underline underline-offset-4">
              Bibliothèque
            </Link>
            , touchez « Voir les aliments proposés », ajoutez-les, puis cliquez sur « Enregistrer ». Revenez ensuite ici.
          </p>
        ) : null}
        {foods?.length ? (
          <>
            <Input
              ref={searchRef}
              type="search"
              className="h-11 shrink-0"
              aria-label="Rechercher un aliment"
              placeholder="Nom ou catégorie"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <ul className="-mx-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-1">
              {results.map((food, index) => (
                <li key={`${food.name}-${index}`}>
                  <button
                    type="button"
                    aria-pressed={food === selected}
                    onClick={() => select(food)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors',
                      food === selected ? 'border-primary/50 bg-primary/10' : 'border-border/70 hover:bg-muted',
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block font-medium">{food.name}</span>
                      <span className="block text-xs text-muted-foreground">{food.category}</span>
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {mealTotal === null ? null : `${Math.round(food.kcal)} kcal ${foodBasis(food.name)}`}
                    </span>
                  </button>
                </li>
              ))}
              {results.length === 0 ? <li className="py-2 text-sm text-muted-foreground">Aucun aliment trouvé.</li> : null}
            </ul>
            {selected ? (
              <form
                className="flex shrink-0 flex-wrap items-end gap-3 rounded-lg border p-3"
                onSubmit={(event) => {
                  event.preventDefault()
                  handleAdd()
                }}
              >
                <p className="basis-full text-sm font-medium">{selected.name}</p>
                <label className="flex w-28 flex-col gap-1 text-xs text-muted-foreground">
                  Quantité ({unit})
                  <Input className="h-11 text-foreground" inputMode="decimal" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
                </label>
                <p className="flex-1 pb-3 text-sm font-medium">{!item ? 'Quantité à indiquer' : mealTotal === null ? null : `≈ ${Math.round(energyKcal(item))} kcal`}</p>
                <Button type="submit" className="h-11" disabled={!item}>
                  Ajouter
                </Button>
              </form>
            ) : null}
          </>
        ) : null}

        <DialogFooter className="items-center sm:justify-between">
          <p role="status" className="text-sm text-muted-foreground">
            {added} {mealTotal === null ? null : `Total du plat : environ ${mealTotal} kcal`}
          </p>
          <Button variant="outline" className="h-11" onClick={onClose}>
            Fermer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
