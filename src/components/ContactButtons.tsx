import { Mail, MessageCircle } from 'lucide-react'
import { LEGAL_INFO } from '@/lib/legal-info'

const CONTACT_GREETING = 'Bonjour Charles, je souhaite réserver mon bilan offert par téléphone.'
// De quoi trier les demandes et préparer le bilan. Aucune question de santé : elle se pose plus tard, avec accord explicite.
const CONTACT_FIELDS = [
  'Ce qui m’intéresse (en personne à Nice, en ligne, petit groupe) : ',
  'Mon objectif : ',
  'Mon niveau (débutant, intermédiaire, confirmé) : ',
  'Séances possibles par semaine : ',
  'Je voudrais commencer (maintenant, dans le mois, plus tard) : ',
  'Ma ville : ',
  'Mes disponibilités pour l’appel : ',
]
const WHATSAPP_HREF = `https://wa.me/${LEGAL_INFO.phone.replace(/\s/g, '').replace(/^0/, '33')}?text=${encodeURIComponent(
  [CONTACT_GREETING, '', ...CONTACT_FIELDS].join('\n'),
)}`
// Par e-mail, Charles n'a pas le numéro de la personne : il faut le demander pour pouvoir l'appeler.
const EMAIL_HREF = `mailto:contact@cp-coaching.fr?subject=${encodeURIComponent('Mon bilan offert')}&body=${encodeURIComponent(
  [CONTACT_GREETING, '', 'Mon numéro de téléphone : ', ...CONTACT_FIELDS].join('\r\n'),
)}`

export function WhatsAppButton() {
  return (
    <a
      href={WHATSAPP_HREF}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90"
    >
      <MessageCircle className="size-5" aria-hidden />
      Mon bilan offert sur WhatsApp
    </a>
  )
}

/** Les deux façons de demander son bilan offert, avec un message déjà préparé. */
export function ContactButtons() {
  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <WhatsAppButton />
        <a
          href={EMAIL_HREF}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-border px-6 text-base font-medium whitespace-nowrap text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          <Mail className="size-4" aria-hidden />
          contact@cp-coaching.fr
        </a>
      </div>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
        Bilan offert, sans engagement : complétez le message déjà préparé, même en quelques mots. Charles vous appelle
        ensuite à l’heure convenue, pour 15 à 30 minutes. Pas d’information de santé dans le message, merci.
      </p>
    </div>
  )
}
