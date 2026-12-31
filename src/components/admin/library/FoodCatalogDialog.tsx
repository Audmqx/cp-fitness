import { useState } from 'react'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { foodSummary, matchesFood, type LibraryFood } from '@/lib/foods'
import { cn } from '@/lib/utils'

interface FoodCatalogDialogProps {
  foods: LibraryFood[]
  onClose: () => void
  onAdd: (foods: LibraryFood[]) => void
}

export function FoodCatalogDialog({ foods, onClose, onAdd }: FoodCatalogDialogProps) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(() => new Set<LibraryFood>())
  const results = foods.filter((food) => matchesFood(food, query))
  const allActive = results.every((food) => selected.has(food))

  function setActive(items: LibraryFood[], active: boolean) {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const item of items) {
        if (active) next.add(item)
        else next.delete(item)
      }
      return next
    })
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Aliments proposés</DialogTitle>
          <DialogDescription>
            Valeurs pour 100 g, table{' '}
            <a href="https://ciqual.anses.fr" target="_blank" rel="noreferrer" className="text-primary underline underline-offset-4">
              Ciqual 2025 de l’Anses
            </a>
            . Pour un produit de marque (skyr, whey, barre), recopiez plutôt
            l’étiquette.
          </DialogDescription>
        </DialogHeader>
        <Input
          type="search"
          className="h-11 shrink-0"
          aria-label="Rechercher un aliment proposé"
          placeholder="Nom ou catégorie"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {results.length > 0 ? (
          <Button variant="outline" className="h-11 shrink-0 self-start" onClick={() => setActive(results, !allActive)}>
            {allActive ? 'Tout retirer du choix' : 'Tout choisir'} ({results.length})
          </Button>
        ) : null}
        <ul className="-mx-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-1">
          {results.map((food) => {
            const active = selected.has(food)
            return (
              <li key={food.name}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActive([food], !active)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors',
                    active ? 'border-primary/50 bg-primary/10' : 'border-border/70 hover:bg-muted',
                  )}
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{food.name}</span>
                    <span className="block text-xs text-muted-foreground">{foodSummary(food)}</span>
                  </span>
                  {active ? <Check className="size-4 shrink-0 text-primary" /> : null}
                </button>
              </li>
            )
          })}
          {results.length === 0 ? <li className="py-2 text-muted-foreground">Aucun aliment trouvé.</li> : null}
        </ul>
        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={onClose}>
            Annuler
          </Button>
          <Button className="h-11" disabled={selected.size === 0} onClick={() => onAdd(foods.filter((food) => selected.has(food)))}>
            {selected.size > 1 ? `Ajouter ${selected.size} aliments` : 'Ajouter'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
