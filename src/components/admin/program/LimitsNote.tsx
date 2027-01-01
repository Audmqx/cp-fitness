import type { Limit } from '@/lib/limits'
import { cn } from '@/lib/utils'

/** Ce que le coach doit garder sous les yeux pendant qu'il construit la séance. */
export function LimitsNote({ limits, compact = false }: { limits: Limit[]; /** Dans une fenêtre : hauteur limitée. */ compact?: boolean }) {
  if (limits.length === 0) return null
  return (
    <dl className={cn('flex flex-col gap-1 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm', compact && 'max-h-24 overflow-y-auto')}>
      {limits.map(({ label, text }) => (
        <div key={label} className="break-words">
          <dt className="inline font-medium">{label} : </dt>
          <dd className="inline">{text}</dd>
        </div>
      ))}
    </dl>
  )
}
