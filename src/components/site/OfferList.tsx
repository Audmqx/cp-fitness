import type { ReactNode } from 'react'
import { Check, Minus } from 'lucide-react'
import type { Offer } from '@/lib/offers'
import { cn } from '@/lib/utils'

interface OfferCardProps {
  offer: Offer
  /** Première offre d'une rangée : fond bleu nuit. */
  strong?: boolean
  /** Accueil : prix et public seulement, le détail est sur la page des tarifs. */
  short?: boolean
  children?: ReactNode
}

export function OfferCard({ offer, strong, short, children }: OfferCardProps) {
  return (
    <li className={cn('coin flex flex-col bg-card p-6 sm:p-7', strong && 'nuit bg-background')}>
      <h3 className="text-xl font-bold">{offer.title}</h3>
      <p className="mt-1 text-base text-muted-foreground">{offer.forWhom}</p>
      <p className="mt-5 flex flex-col">
        {offer.pricePrefix && <span className="text-base font-semibold">{offer.pricePrefix}</span>}
        <span className="titre text-5xl leading-tight tabular-nums">{offer.price}</span>
        <span className="text-base font-semibold">{offer.unit}</span>
      </p>
      {offer.secondPrice && <p className="mt-2 text-base font-semibold text-gold-text">{offer.secondPrice}</p>}
      <ul className={cn('mt-4 mb-6 flex flex-col gap-2 text-base text-muted-foreground', !short && 'border-t pt-5')}>
        {(short ? offer.includes.slice(0, 2) : offer.includes).map((item) => (
          <li key={item} className={cn('flex gap-3', short && 'max-sm:hidden')}>
            <Check className="mt-1 size-4 shrink-0 text-gold-text" aria-hidden />
            {item}
          </li>
        ))}
        {offer.notIncluded && (
          <li className="flex gap-3">
            <Minus className="mt-1 size-4 shrink-0" aria-hidden />
            {offer.notIncluded}
          </li>
        )}
      </ul>
      {children ? <div className="mt-auto">{children}</div> : null}
    </li>
  )
}
