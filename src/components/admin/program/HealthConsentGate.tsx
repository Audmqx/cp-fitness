import type { ReactNode } from 'react'
import { ShieldCheck, ShieldQuestion, ShieldX } from 'lucide-react'
import type { HealthConsent } from '@/lib/health-consent'

function describe({ status, answeredAt }: HealthConsent) {
  const date = answeredAt ? ` le ${new Date(answeredAt).toLocaleDateString('fr-FR')}` : ''
  if (status === 'granted') {
    return { Icon: ShieldCheck, title: `Accord santé donné${date}`, text: null }
  }
  if (status === 'refused') {
    return {
      Icon: ShieldX,
      title: `Accord santé refusé${date}`,
      text: 'Les données de santé ont été effacées et ne peuvent pas être saisies. Le client peut changer d’avis dans son espace.',
    }
  }
  return {
    Icon: ShieldQuestion,
    title: 'Accord santé en attente',
    text: 'Saisie bloquée tant que le client n’a pas répondu dans son espace, bouclier en haut de l’écran. La réponse s’affiche ici toute seule. Les données déjà notées restent visibles.',
  }
}

/** Affiche la réponse du client sur ses données de santé. */
export function HealthConsentNotice({ consent, lockedText }: { consent: HealthConsent; lockedText?: string }) {
  const { Icon, title, text: defaultText } = describe(consent)
  const text = lockedText && consent.status !== 'granted' ? lockedText : defaultText

  return (
    <div className="flex gap-3 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <div>
        <p className="font-medium">{title}</p>
        {text ? <p className="mt-1 text-muted-foreground">{text}</p> : null}
      </div>
    </div>
  )
}

interface HealthConsentGateProps {
  consent: HealthConsent
  /** Remplace l'explication quand la saisie est bloquée. */
  lockedText?: string
  children: ReactNode
}

/** Affiche la réponse du client et bloque la saisie des données de santé sans son accord. */
export function HealthConsentGate({ consent, lockedText, children }: HealthConsentGateProps) {
  const locked = consent.status !== 'granted'

  return (
    <div className="flex flex-col gap-4">
      <HealthConsentNotice consent={consent} lockedText={lockedText} />
      <div inert={locked} className={locked ? 'opacity-70' : undefined}>
        {children}
      </div>
    </div>
  )
}
