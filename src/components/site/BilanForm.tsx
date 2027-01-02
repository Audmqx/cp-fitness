import { useId, useState, type ReactNode } from 'react'
import { Check, Copy, Mail, MessageCircle } from 'lucide-react'
import {
  bilanMessage,
  emailHref,
  GOALS,
  RHYTHMS,
  SITUATIONS,
  STARTS,
  UNDECIDED,
  whatsappHref,
  type BilanRequest,
} from '@/lib/contact'
import { COMPANY, IN_PERSON, ONLINE } from '@/lib/offers'

const OFFERS = [...IN_PERSON.map(({ title }) => title), ...ONLINE.map(({ title }) => title), COMPANY.title, UNDECIDED]

interface BilanFormProps {
  request: BilanRequest
  onChange: (request: BilanRequest) => void
}

/** Prépare le message de demande de bilan dans le navigateur. Le site n'enregistre et n'envoie rien lui-même. */
export function BilanForm({ request, onChange }: BilanFormProps) {
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null)
  const message = bilanMessage(request)

  function set(key: keyof BilanRequest, value: string) {
    setCopied(null)
    onChange({ ...request, [key]: value })
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(bilanMessage(request, true))
      setCopied('yes')
    } catch {
      setCopied('failed')
    }
  }

  const choice = (key: keyof BilanRequest, label: string, options: string[]) => (
    <Field label={label}>
      {(id) => (
        <select id={id} className="champ" value={request[key]} onChange={(event) => set(key, event.target.value)}>
          <option value="">À choisir</option>
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      )}
    </Field>
  )

  return (
    <section id="bilan" tabIndex={-1} className="outline-none scroll-mt-4 bg-muted py-13 sm:py-24">
      <div className="site-width grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="titre text-[clamp(1.75rem,3.6vw,2.75rem)] leading-[1.05] text-balance">Parlons de votre objectif</h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Le bilan est offert et sans engagement : un appel de 15 à 30 minutes, à l’heure convenue ensemble. Complétez ce que
            vous voulez, votre message se prépare tout seul.
          </p>
          <form className="mt-8 grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4" onSubmit={(event) => event.preventDefault()}>
            {choice('situation', 'Ma situation', SITUATIONS)}
            {choice('goal', 'Mon objectif', GOALS)}
            {choice('offer', 'Ce qui m’intéresse', OFFERS)}
            {choice('rhythm', 'Séances par semaine', RHYTHMS)}
            {choice('start', 'Je voudrais commencer', STARTS)}
            <Field label="Ma ville">
              {(id) => (
                <input
                  id={id}
                  className="champ"
                  autoComplete="address-level2"
                  value={request.city}
                  onChange={(event) => set('city', event.target.value)}
                />
              )}
            </Field>
            <div className="col-span-2">
              <Field label="Mes disponibilités pour l’appel">
                {(id) => (
                  <input
                    id={id}
                    className="champ"
                    placeholder="Par exemple : mardi après 18 h"
                    autoComplete="off"
                    value={request.availability}
                    onChange={(event) => set('availability', event.target.value)}
                  />
                )}
              </Field>
            </div>
          </form>
        </div>

        <div className="lg:pt-2">
          <h3 className="text-lg font-bold">Votre message</h3>
          <p className="mt-3 rounded-lg border bg-background p-5 text-base whitespace-pre-line">{message}</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a href={whatsappHref(message)} target="_blank" rel="noopener noreferrer" className="bouton-elan">
              <MessageCircle className="size-5" aria-hidden />
              Ouvrir dans WhatsApp
            </a>
            <a href={emailHref('Mon bilan offert', bilanMessage(request, true))} className="bouton-trait">
              <Mail className="size-5" aria-hidden />
              Envoyer par e-mail
            </a>
          </div>
          <button
            type="button"
            onClick={() => void copy()}
            className="mt-2 inline-flex min-h-11 items-center gap-2 text-base font-medium underline underline-offset-4"
          >
            {copied === 'yes' ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            Rien ne s’ouvre ? Copier le message
          </button>
          <p role="status" className="text-base font-medium">
            {copied === 'yes' ? 'Message copié. Collez-le dans un e-mail à contact@cp-coaching.fr.' : null}
            {copied === 'failed' ? 'La copie n’a pas marché. Écrivez à contact@cp-coaching.fr.' : null}
          </p>
          <p className="mt-3 text-base text-muted-foreground">
            Rien ne part sans vous : vous relisez le message avant de l’envoyer. Pas d’information de santé ici, merci : nous en
            parlerons plus tard, avec votre accord.
          </p>
        </div>
      </div>
    </section>
  )
}

function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="flex h-full min-w-0 flex-col justify-end gap-1.5">
      <label htmlFor={id} className="text-base leading-snug font-semibold">
        {label}
      </label>
      {children(id)}
    </div>
  )
}
