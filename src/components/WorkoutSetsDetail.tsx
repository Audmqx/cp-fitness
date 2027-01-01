import type { PlannedExercise } from '@/api/coachApi'
import { formatLoad, formatPlan, formatSet, type LoggedSet } from '@/lib/workout'

interface WorkoutSetsDetailProps {
  sets: Record<string, LoggedSet[]>
  /** Affiche aussi ce qui était prévu. */
  planned?: PlannedExercise[] | null
  open?: boolean
}

/** Séries d'une séance, repliées par défaut : « Voir les séries ». */
export function WorkoutSetsDetail({ sets, planned, open = false }: WorkoutSetsDetailProps) {
  const exercises = Object.entries(sets)
  const skipped = (planned ?? []).filter((item) => !sets[item.exercise]).map((item) => item.exercise)
  if (exercises.length === 0) return null

  /** Un exercice présent deux fois dans la séance a deux objectifs. */
  const target = (exercise: string) =>
    (planned ?? [])
      .filter((item) => item.exercise === exercise)
      .map((item) => [formatPlan({ sets: item.sets ?? '', reps: item.reps ?? '' }), formatLoad(item.load)].filter(Boolean).join(', '))
      .filter(Boolean)
      .join(' puis ')

  return (
    <details className="mt-2 text-sm" open={open}>
      <summary className="w-fit cursor-pointer py-1 font-medium text-primary">Voir les séries</summary>
      <ul className="mt-2 flex flex-col gap-3">
        {exercises.map(([exercise, exerciseSets]) => (
          <li key={exercise}>
            <p className="font-medium">{exercise}</p>
            {target(exercise) ? <p className="text-xs text-muted-foreground">Prévu : {target(exercise)}</p> : null}
            <ol className="mt-1 flex flex-wrap gap-1.5">
              {exerciseSets.map((set, index) => (
                <li key={index} className="rounded-md bg-muted px-2 py-1 text-xs tabular-nums">
                  {formatSet(set)}
                  {set.note ? <span className="text-muted-foreground"> — {set.note}</span> : null}
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ul>
      {skipped.length > 0 ? <p className="mt-3 text-muted-foreground">Pas fait : {skipped.join(', ')}</p> : null}
    </details>
  )
}
