import { useState } from 'react'
import { ExerciseFilters } from '@/components/admin/library/ExerciseFilters'
import { LimitsNote } from '@/components/admin/program/LimitsNote'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { movementOf, similarExercises } from '@/lib/exercise-movement'
import { equipmentOptions, exerciseSummary, searchExercises, type LibraryExercise } from '@/lib/library'
import type { Limit } from '@/lib/limits'
import { exerciseCode } from '@/lib/templates'

interface ReplaceExerciseDialogProps {
  exercise: string
  library: LibraryExercise[]
  /** Exercices déjà dans le bloc : inutile de les proposer. */
  others: string[]
  limits: Limit[]
  onClose: () => void
  onChoose: (exercise: LibraryExercise) => void
}

const PROPOSED = 3

export function ReplaceExerciseDialog({ exercise, library, others, limits, onClose, onChoose }: ReplaceExerciseDialogProps) {
  const similar = similarExercises(exercise, library, { excluded: others, available: limits.find(({ label }) => label === 'Matériel')?.text })
  const [searching, setSearching] = useState(similar.length === 0)
  const [limit, setLimit] = useState(PROPOSED)
  const [query, setQuery] = useState('')
  const [equipment, setEquipment] = useState('')
  const { name } = exerciseCode(exercise)
  const movement = movementOf(exercise)
  const shown = searching ? searchExercises(library, query, equipment) : similar.slice(0, limit)

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Remplacer « {name} »</DialogTitle>
          <DialogDescription>
            {searching
              ? 'Cherchez dans toute votre bibliothèque.'
              : movement
                ? `Exercices proches, geste : ${movement.toLowerCase()}. Le nombre de séries reste, la charge est à choisir de nouveau.`
                : 'Exercices pour les mêmes muscles. Le nombre de séries reste, la charge est à choisir de nouveau.'}
          </DialogDescription>
        </DialogHeader>
        <LimitsNote compact limits={limits} />
        {searching ? (
          <ExerciseFilters query={query} onQuery={setQuery} equipment={equipment} onEquipment={setEquipment} options={equipmentOptions(library)} />
        ) : null}
        <ul className="-mx-1 flex max-h-[45vh] flex-col gap-1 overflow-y-auto px-1">
          {shown.map((item, index) => (
            <li key={`${item.name}-${index}`}>
              <button
                type="button"
                onClick={() => onChoose(item)}
                className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-border/70 px-3 py-2.5 text-left transition-colors hover:bg-muted"
              >
                <span className="min-w-0">
                  <span className="block font-medium">{item.name}</span>
                  <span className="block text-xs text-muted-foreground">{exerciseSummary(item)}</span>
                </span>
                <span className="shrink-0 font-medium text-primary">Choisir</span>
              </button>
            </li>
          ))}
          {shown.length === 0 ? <li className="py-2 text-muted-foreground">Aucun exercice trouvé.</li> : null}
        </ul>
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          {!searching && similar.length > limit ? (
            <Button variant="outline" className="h-11 w-full" onClick={() => setLimit((current) => current + 5)}>
              Voir d’autres exercices proches
            </Button>
          ) : null}
          {searching ? null : (
            <Button variant="outline" className="h-11 w-full" onClick={() => setSearching(true)}>
              Chercher dans la bibliothèque
            </Button>
          )}
          <Button variant="ghost" className="h-11 w-full" onClick={onClose}>
            Garder l’exercice actuel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
