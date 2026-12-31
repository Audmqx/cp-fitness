import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { LibraryData } from '@/api/coachApi'
import { FieldCard, type CardField } from '@/components/admin/FieldCard'
import { CatalogDialog } from '@/components/admin/library/CatalogDialog'
import { ExerciseFilters } from '@/components/admin/library/ExerciseFilters'
import { FixesDialog } from '@/components/admin/library/FixesDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { applyFixes, exerciseFixes, missingExercises, unknownExercises } from '@/lib/exercise-review'
import { equipmentOptions, exerciseSummary, matchesExercise } from '@/lib/library'

type Exercise = LibraryData['exercises'][number]

const PAGE_SIZE = 30

const FIELDS: CardField<keyof Exercise>[] = [
  { key: 'name', label: 'Nom', span: 'col-span-6 sm:col-span-3' },
  { key: 'muscleGroup', label: 'Groupe musculaire', span: 'col-span-6 sm:col-span-3' },
  { key: 'equipment', label: 'Matériel (séparé par +)', span: 'col-span-6' },
  { key: 'sets', label: 'Séries', span: 'col-span-3' },
  { key: 'reps', label: 'Reps', span: 'col-span-3' },
  { key: 'rir', label: 'RIR', span: 'col-span-3' },
  { key: 'rest', label: 'Repos', span: 'col-span-3' },
  { key: 'note', label: 'Note', span: 'col-span-6', multiline: true },
  { key: 'videoUrl', label: 'Vidéo', span: 'col-span-6' },
]

const emptyExercise: Exercise = {
  name: '',
  muscleGroup: '',
  equipment: '',
  sets: '',
  reps: '',
  rir: '',
  rest: '',
  note: '',
  videoUrl: '',
}

interface ExercisesCardProps {
  exercises: Exercise[]
  onChange: (exercises: Exercise[]) => void
}

export function ExercisesCard({ exercises, onChange }: ExercisesCardProps) {
  const [query, setQuery] = useState('')
  const [equipment, setEquipment] = useState('')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [dialog, setDialog] = useState<'catalog' | 'fixes' | null>(null)

  // L'annulation d'une suppression peut arriver après d'autres modifications : repartir de la liste actuelle.
  const latest = useRef(exercises)
  useEffect(() => {
    latest.current = exercises
  }, [exercises])

  const missing = useMemo(() => missingExercises(exercises), [exercises])
  const fixes = useMemo(() => exerciseFixes(exercises), [exercises])

  // La fiche ouverte reste affichée même si sa modification ne correspond plus à la recherche.
  const matches = exercises
    .map((exercise, index) => ({ exercise, index }))
    .filter(({ exercise, index }) => index === openIndex || matchesExercise(exercise, query, equipment))
  const visible = matches.filter(({ index }, position) => position < limit || index === openIndex)

  function resetView() {
    setQuery('')
    setEquipment('')
    setLimit(PAGE_SIZE)
  }

  function addEmpty() {
    resetView()
    onChange([{ ...emptyExercise }, ...exercises])
    setOpenIndex(0)
  }

  function remove(index: number) {
    const removed = exercises[index]
    onChange(exercises.filter((_, i) => i !== index))
    setOpenIndex(null)
    toast.success(`« ${removed.name || 'Exercice sans nom'} » supprimé.`, {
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

  function addFromCatalog(added: Exercise[]) {
    onChange([...exercises, ...added])
    setDialog(null)
    toast.success(
      `${added.length > 1 ? `${added.length} exercices ajoutés` : 'Exercice ajouté'}. Cliquez sur « Enregistrer » pour garder ce changement.`,
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Exercices ({exercises.length})</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button variant="outline" className="h-11" onClick={addEmpty}>
            + Exercice
          </Button>
          {fixes.length > 0 ? (
            <Button variant="outline" className="h-11" onClick={() => setDialog('fixes')}>
              Voir les corrections proposées ({fixes.length})
            </Button>
          ) : null}
          {missing.length > 0 ? (
            <Button variant="outline" className="h-11" onClick={() => setDialog('catalog')}>
              Voir les exercices proposés ({missing.length})
            </Button>
          ) : null}
        </div>

        {exercises.length > 0 ? (
          <ExerciseFilters
            query={query}
            onQuery={(value) => {
              setQuery(value)
              setLimit(PAGE_SIZE)
            }}
            equipment={equipment}
            onEquipment={(value) => {
              setEquipment(value)
              setLimit(PAGE_SIZE)
            }}
            options={equipmentOptions(exercises)}
          />
        ) : null}

        <ul className="flex flex-col gap-2">
          {visible.map(({ exercise, index }) =>
            index === openIndex ? (
              <FieldCard
                key={index}
                title={exercise.name || 'Nouvel exercice'}
                actions={
                  <Button variant="outline" className="h-11" onClick={() => setOpenIndex(null)}>
                    Fermer
                  </Button>
                }
                footer={
                  <Button variant="destructive" className="mt-3 h-11" onClick={() => remove(index)}>
                    <Trash2 /> Supprimer cet exercice
                  </Button>
                }
                fields={FIELDS}
                values={{ ...exercise, equipment: exercise.equipment ?? '' }}
                onChange={(key, value) =>
                  onChange(exercises.map((item, i) => (i === index ? { ...item, [key]: value } : item)))
                }
              />
            ) : (
              <li key={index}>
                <button
                  type="button"
                  aria-expanded={false}
                  onClick={() => setOpenIndex(index)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-border/70 px-3 py-2.5 text-left transition-colors hover:bg-muted"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{exercise.name || 'Exercice sans nom'}</span>
                    <span className="block text-xs text-muted-foreground">{exerciseSummary(exercise)}</span>
                  </span>
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                </button>
              </li>
            ),
          )}
        </ul>
        {exercises.length > 0 && matches.length === 0 ? (
          <p className="text-muted-foreground">Aucun exercice trouvé.</p>
        ) : null}
        {matches.length > limit ? (
          <Button variant="outline" className="h-11" onClick={() => setLimit(limit + PAGE_SIZE)}>
            Afficher plus ({matches.length - limit} restants)
          </Button>
        ) : null}
      </CardContent>

      {dialog === 'catalog' ? (
        <CatalogDialog exercises={missing} onClose={() => setDialog(null)} onAdd={addFromCatalog} />
      ) : null}
      {dialog === 'fixes' ? (
        <FixesDialog
          fixes={fixes}
          unknownNames={unknownExercises(exercises).map((exercise) => exercise.name)}
          onClose={() => setDialog(null)}
          onApply={(chosen) => {
            onChange(applyFixes(exercises, chosen))
            setDialog(null)
            toast.success('Corrections appliquées. Cliquez sur « Enregistrer » pour les garder.')
          }}
        />
      ) : null}
    </Card>
  )
}
