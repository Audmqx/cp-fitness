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
import { foodSummary, uncheckedFoods, type FoodIssue, type LibraryFood } from '@/lib/foods'

interface FoodFixesDialogProps {
  foods: LibraryFood[]
  issues: FoodIssue[]
  onClose: () => void
  onApply: (issues: FoodIssue[]) => void
}

export function FoodFixesDialog({ foods, issues, onClose, onApply }: FoodFixesDialogProps) {
  const [checked, setChecked] = useState<number[]>([])
  const fixable = issues.filter(({ suggestion }) => suggestion)
  const manual = issues.filter(({ suggestion }) => !suggestion)
  const chosen = fixable.filter(({ index }) => checked.includes(index))
  const unchecked = uncheckedFoods(foods)

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Valeurs à vérifier</DialogTitle>
          <DialogDescription>
            Comparées à la table Ciqual 2025 de l’Anses. Un écart n’est pas forcément une erreur : le riz ou les pâtes cuits changent
            avec l’eau absorbée, et l’étiquette d’un produit reste plus juste. Cochez ce que vous voulez remplacer.
          </DialogDescription>
        </DialogHeader>
        <ul className="-mx-1 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-1">
          {fixable.map(({ index, reference, suggestion }) => (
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
                    Ciqual, « {reference} » : {foodSummary({ ...foods[index], ...suggestion })}
                  </span>
                  {suggestion && suggestion.name !== foods[index].name ? (
                    <span className="mt-1 block text-xs text-primary">Nouveau nom : {suggestion.name}</span>
                  ) : null}
                </span>
              </label>
            </li>
          ))}
          {manual.map(({ index, expectedKcal }) => (
            <li key={index} className="rounded-lg border border-border/70 p-3 text-sm">
              <span className="block font-medium">{foods[index].name}</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {Math.round(foods[index].kcal)} kcal notées, mais ces macros donnent environ {expectedKcal} kcal. À corriger vous-même
                d’après l’étiquette.
              </span>
            </li>
          ))}
        </ul>
        {unchecked.length > 0 ? (
          <p className="max-h-16 shrink-0 overflow-y-auto text-xs text-muted-foreground">
            Non comparés à la table (à la pièce, à la cuillère ou absents) : {unchecked.map((food) => food.name).join(', ')}.
          </p>
        ) : null}
        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={onClose}>
            {fixable.length > 0 ? 'Annuler' : 'Fermer'}
          </Button>
          {fixable.length > 0 ? (
            <Button className="h-11" disabled={chosen.length === 0} onClick={() => onApply(chosen)}>
              {chosen.length > 1 ? `Corriger ${chosen.length} aliments` : 'Corriger'}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
