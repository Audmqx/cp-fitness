import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExerciseFilters } from '@/components/admin/library/ExerciseFilters'
import { ExerciseOption } from '@/components/admin/library/ExerciseOption'
import { LimitsNote } from '@/components/admin/program/LimitsNote'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Limit } from '@/lib/limits'
import { equipmentOptions, searchExercises, type LibraryExercise } from '@/lib/library'

interface ExerciseLibraryPickerProps {
  exercises: LibraryExercise[]
  limits: Limit[]
  onClose: () => void
  onAdd: (exercises: LibraryExercise[]) => void
}

export function ExerciseLibraryPicker({ exercises, limits, onClose, onAdd }: ExerciseLibraryPickerProps) {
  const [query, setQuery] = useState('')
  const [equipment, setEquipment] = useState('')
  const [selected, setSelected] = useState<LibraryExercise[]>([])
  const results = searchExercises(exercises, query, equipment)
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

        <LimitsNote compact limits={limits} />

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
            <ExerciseFilters
              query={query}
              onQuery={setQuery}
              equipment={equipment}
              onEquipment={setEquipment}
              options={equipmentOptions(exercises)}
            />
            <ul className="-mx-1 flex max-h-[45vh] flex-col gap-1 overflow-y-auto px-1">
              {results.map((exercise, index) => (
                <li key={`${exercise.name}-${index}`}>
                  <ExerciseOption
                    exercise={exercise}
                    active={selected.includes(exercise)}
                    onToggle={() => toggle(exercise)}
                  />
                </li>
              ))}
              {results.length === 0 ? <li className="py-2 text-muted-foreground">Aucun exercice trouvé.</li> : null}
            </ul>
          </>
        )}

        {selected.some((exercise) => /hiit/i.test(exercise.muscleGroup ?? '')) ? (
          <p role="status" className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm">
            HIIT : seulement pour une personne déjà active, questionnaire de santé vérifié.
          </p>
        ) : null}

        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={onClose}>
            {isEmpty ? 'Fermer' : 'Annuler'}
          </Button>
          {isEmpty ? null : (
            <Button className="h-11" disabled={selected.length === 0} onClick={() => onAdd(selected)}>
              {selected.length > 1 ? `Ajouter ${selected.length} exercices` : 'Ajouter'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
