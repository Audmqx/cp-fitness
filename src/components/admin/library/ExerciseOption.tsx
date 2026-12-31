import { Check } from 'lucide-react'
import { exerciseSummary, type LibraryExercise } from '@/lib/library'
import { cn } from '@/lib/utils'

interface ExerciseOptionProps {
  exercise: LibraryExercise
  active: boolean
  onToggle: () => void
  showNote?: boolean
}

export function ExerciseOption({ exercise, active, onToggle, showNote }: ExerciseOptionProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onToggle}
      className={cn(
        'flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors',
        active ? 'border-primary/50 bg-primary/10' : 'border-border/70 hover:bg-muted',
      )}
    >
      <span className="min-w-0">
        <span className="block font-medium">{exercise.name}</span>
        <span className="block text-xs text-muted-foreground">{exerciseSummary(exercise)}</span>
        {showNote && exercise.note ? <span className="mt-1 block text-xs">{exercise.note}</span> : null}
      </span>
      {active ? <Check className="size-4 shrink-0 text-primary" /> : null}
    </button>
  )
}
