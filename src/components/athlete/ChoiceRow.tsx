import { cn } from '@/lib/utils'

interface ChoiceRowProps<T> {
  label: string
  options: { value: T; label: string }[]
  value: T | null
  onChange: (value: T) => void
}

/** Une question, une réponse à toucher. */
export function ChoiceRow<T extends string | number | boolean>({ label, options, value, onChange }: ChoiceRowProps<T>) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              'min-h-11 rounded-lg border px-3 text-sm transition-colors',
              value === option.value ? 'border-primary bg-primary/15 font-medium text-primary' : 'border-border/70 hover:border-primary/40',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
