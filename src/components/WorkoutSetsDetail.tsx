import { formatSet, type LoggedSet } from '@/lib/workout'

/** Séries d'une séance, repliées par défaut : « Voir les séries ». */
export function WorkoutSetsDetail({ sets, open = false }: { sets: Record<string, LoggedSet[]>; open?: boolean }) {
  const exercises = Object.entries(sets)
  if (exercises.length === 0) return null

  return (
    <details className="mt-2 text-sm" open={open}>
      <summary className="w-fit cursor-pointer py-1 font-medium text-primary">Voir les séries</summary>
      <ul className="mt-2 flex flex-col gap-3">
        {exercises.map(([exercise, exerciseSets]) => (
          <li key={exercise}>
            <p className="font-medium">{exercise}</p>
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
    </details>
  )
}
