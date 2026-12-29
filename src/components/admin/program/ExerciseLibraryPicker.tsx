import { useState } from 'react'
import { Link } from 'react-router-dom'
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
import { searchExercises, type LibraryExercise } from '@/lib/library'
import { cn } from '@/lib/utils'

interface ExerciseLibraryPickerProps {
  exercises: LibraryExercise[]
  onClose: () => void
  onAdd: (exercises: LibraryExercise[]) => void
}

export function ExerciseLibraryPicker({ exercises, onClose, onAdd }: ExerciseLibraryPickerProps) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<LibraryExercise[]>([])
  const results = searchExercises(exercises, query)
  const isEmpty = searchExercises(exercises, '').length === 0

  function toggle(exercise: LibraryExercise) {
    setSelected((prev) => (prev.includes(exercise) ? prev.filter((item) => item !== exercise) : [...prev, exercise]))
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Choisir dans la bibliothèque</DialogTitle>
          <DialogDescription>Les exercices s’ajoutent au bloc dans l’ordre où vous les choisissez.</DialogDescription>
        </DialogHeader>

        {isEmpty ? (
          <p className="text-sm text-muted-foreground">
            Votre bibliothèque est vide. Remplissez-la depuis la page{' '}
            <Link to="/admin/library" target="_blank" className="text-primary underline underline-offset-4">
              Bibliothèque
            </Link>
            , ou saisissez un exercice dans la séance puis cliquez sur le signet au bout de sa ligne.
          </p>
        ) : (
          <>
            <Input
              type="search"
              aria-label="Rechercher un exercice"
              placeholder="Nom ou groupe musculaire"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <ul className="-mx-1 flex max-h-[45vh] flex-col gap-1 overflow-y-auto px-1">
              {results.map((exercise, index) => {
                const position = selected.indexOf(exercise)
                const active = position !== -1
                return (
                  <li key={`${exercise.name}-${index}`}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggle(exercise)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors',
                        active ? 'border-primary/50 bg-primary/10' : 'border-border/70 hover:bg-muted',
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block font-medium">{exercise.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {[exercise.muscleGroup, exercise.sets && exercise.reps ? `${exercise.sets} × ${exercise.reps}` : '']
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </span>
                      {active ? <Check className="size-4 shrink-0 text-primary" /> : null}
                    </button>
                  </li>
                )
              })}
              {results.length === 0 ? <li className="py-2 text-muted-foreground">Aucun exercice trouvé.</li> : null}
            </ul>
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {isEmpty ? 'Fermer' : 'Annuler'}
          </Button>
          {isEmpty ? null : (
            <Button disabled={selected.length === 0} onClick={() => onAdd(selected)}>
              {selected.length > 1 ? `Ajouter ${selected.length} exercices` : 'Ajouter'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
