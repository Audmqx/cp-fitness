import { cn } from '@/lib/utils'

/** Monogramme « CP ». Même dessin que `public/favicon.svg` et les icônes de l'application. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" strokeWidth="5" className={cn('size-8 shrink-0', className)} aria-hidden>
      <rect x="1" y="1" width="62" height="62" rx="15" strokeWidth="1.5" className="fill-card stroke-primary/40" />
      <path d="M32.84 23.16a12.5 12.5 0 1 0 0 17.68" className="stroke-foreground" />
      <path d="M41 47V19.5h5.5a7.5 7.5 0 0 1 0 15H41" className="stroke-primary" />
    </svg>
  )
}
