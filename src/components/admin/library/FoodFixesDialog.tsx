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
import { foodSummary, type FoodIssue, type LibraryFood } from '@/lib/foods'

interface FoodFixesDialogProps {
  foods: LibraryFood[]
  issues: FoodIssue[]
  onClose: () => void
  onApply: (issues: FoodIssue[]) => void
}

export function FoodFixesDialog({ foods, issues, onClose, onApply }: FoodFixesDialogProps) {
  const [skipped, setSkipped] = useState<number[]>([])
  const fixable = issues.filter(({ suggestion }) => suggestion)
  const manual = issues.filter(({ suggestion }) => !suggestion)
  const chosen = fixable.filter(({ index }) => !skipped.includes(index))

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Valeurs à vérifier</DialogTitle>
          <DialogDescription>
            Comparées à la table Ciqual de l’Anses. Décochez un aliment si vos valeurs viennent de l’étiquette du produit.
          </DialogDescription>
        </DialogHeader>
        <ul className="-mx-1 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-1">
          {fixable.map(({ index, reference, suggestion }) => (
            <li key={index}>
              <label className="flex cursor-pointer gap-3 rounded-lg border border-border/70 p-3">
                <Checkbox
                  className="mt-0.5"
                  checked={!skipped.includes(index)}
                  onCheckedChange={(checked) =>
                    setSkipped((prev) => (checked ? prev.filter((item) => item !== index) : [...prev, index]))
                  }
                />
                <span className="min-w-0 text-sm">
                  <span className="block font-medium">{foods[index].name}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">Aujourd’hui : {foodSummary(foods[index])}</span>
                  <span className="mt-1 block text-xs">
                    Ciqual, « {reference} » : {foodSummary({ ...foods[index], ...suggestion })}
                  </span>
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
