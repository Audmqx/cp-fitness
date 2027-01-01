import type { Limit } from '@/lib/limits'

/** Ce que le coach doit garder sous les yeux pendant qu'il construit la séance. */
export function LimitsNote({ limits }: { limits: Limit[] }) {
  if (limits.length === 0) return null
  return (
    <dl className="flex flex-col gap-1 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm">
      {limits.map(({ label, text }) => (
        <div key={label} className="break-words">
          <dt className="inline font-medium">{label} : </dt>
          <dd className="inline">{text}</dd>
        </div>
      ))}
    </dl>
  )
}
