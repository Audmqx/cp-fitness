import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cookFoods, foodSummary, rawFoodIndexes, type LibraryFood } from '@/lib/foods'

interface RawFoodsDialogProps {
  foods: LibraryFood[]
  onClose: () => void
  onApply: (foods: LibraryFood[], count: number) => void
}

export function RawFoodsDialog({ foods, onClose, onApply }: RawFoodsDialogProps) {
  const { known, unknown } = rawFoodIndexes(foods)
  const [checked, setChecked] = useState(known)
  // Dans l'ordre de la liste : de deux doublons, le premier est remplacé et l'autre supprimé.
  const chosen = [...known, ...unknown].filter((index) => checked.includes(index))
  const cooked = cookFoods(foods, chosen)

  function handleApply() {
    const next = foods.flatMap((food, index) => {
      const replacement = cooked.get(index)
      return replacement === null ? [] : [replacement ?? food]
    })
    onApply(next, chosen.length)
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Retirer les aliments crus</DialogTitle>
          <DialogDescription>
            Décochez ceux à garder. Les nouvelles valeurs sont pour le poids cuit : la viande perd du poids à la cuisson, le riz et les
            pâtes en prennent. Les repas déjà préparés pour vos clients ne changent pas.
          </DialogDescription>
        </DialogHeader>
        <ul className="-mx-1 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-1">
          {[...known, ...unknown].map((index) => {
            const replacement = cooked.get(index)
            return (
              <li key={index}>
                <label className="flex cursor-pointer gap-3 rounded-lg border border-border/70 p-3">
                  <Checkbox
                    className="mt-0.5"
                    checked={checked.includes(index)}
                    onCheckedChange={(active) =>
                      setChecked((prev) => (active ? [...prev, index] : prev.filter((item) => item !== index)))
                    }
                  />
                  <span className="min-w-0 text-sm">
                    <span className="block font-medium">{foods[index].name}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">Aujourd’hui : {foodSummary(foods[index])}</span>
                    <span className="mt-1 block text-xs">
                      {replacement
                        ? `Remplacé par « ${replacement.name} » : ${foodSummary(replacement)}`
                        : unknown.includes(index)
                          ? `${replacement === null ? 'Supprimé' : 'Gardé'} : sa version cuite n’est pas dans la table, à vous de choisir`
                          : replacement === null
                            ? 'Supprimé : sa version cuite est déjà dans votre liste'
                            : 'Gardé tel quel'}
                    </span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={onClose}>
            Annuler
          </Button>
          <Button className="h-11" disabled={chosen.length === 0} onClick={handleApply}>
            {chosen.length > 1 ? `Retirer ${chosen.length} aliments crus` : 'Retirer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
