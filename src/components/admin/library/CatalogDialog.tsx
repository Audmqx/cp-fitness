import { useState } from 'react'
import { ExerciseFilters } from '@/components/admin/library/ExerciseFilters'
import { ExerciseOption } from '@/components/admin/library/ExerciseOption'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { equipmentOptions, searchExercises, type LibraryExercise } from '@/lib/library'

interface CatalogDialogProps {
  exercises: LibraryExercise[]
  onClose: () => void
  onAdd: (exercises: LibraryExercise[]) => void
}

export function CatalogDialog({ exercises, onClose, onAdd }: CatalogDialogProps) {
  const [query, setQuery] = useState('')
  const [equipment, setEquipment] = useState('')
  const [selected, setSelected] = useState(() => new Set(exercises))
  const results = searchExercises(exercises, query, equipment)
  const allActive = results.every((exercise) => selected.has(exercise))

  function setActive(items: LibraryExercise[], active: boolean) {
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
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Exercices proposés</DialogTitle>
          <DialogDescription>
            Ils ne sont pas encore dans votre bibliothèque. Touchez un exercice pour le retirer du choix. Les séries et
            répétitions sont des repères pour un adulte en bonne santé, à ajuster à chaque client.
          </DialogDescription>
        </DialogHeader>
        <ExerciseFilters
          query={query}
          onQuery={setQuery}
          equipment={equipment}
          onEquipment={setEquipment}
          options={equipmentOptions(exercises)}
        />
        {results.length > 0 ? (
          <Button variant="outline" className="h-11 self-start" onClick={() => setActive(results, !allActive)}>
            {allActive ? 'Tout retirer du choix' : 'Tout choisir'} ({results.length})
          </Button>
        ) : null}
        <ul className="-mx-1 flex max-h-[40vh] flex-col gap-1 overflow-y-auto px-1">
          {results.map((exercise) => (
            <li key={exercise.name}>
              <ExerciseOption
                exercise={exercise}
                showNote
                active={selected.has(exercise)}
                onToggle={() => setActive([exercise], !selected.has(exercise))}
              />
            </li>
          ))}
          {results.length === 0 ? <li className="py-2 text-muted-foreground">Aucun exercice trouvé.</li> : null}
        </ul>
        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={onClose}>
            Annuler
          </Button>
          <Button
            className="h-11"
            disabled={selected.size === 0}
            onClick={() => onAdd(exercises.filter((exercise) => selected.has(exercise)))}
          >
            {selected.size > 1 ? `Ajouter ${selected.size} exercices` : 'Ajouter'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
