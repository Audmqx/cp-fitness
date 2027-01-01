import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, Check, Mail, Minus } from 'lucide-react'
import { ContactButtons, WhatsAppButton } from '@/components/ContactButtons'
import { SiteFooter } from '@/components/SiteFooter'
import { COMPANY, IN_PERSON, ONLINE, type Offer } from '@/lib/offers'

const COMPANY_HREF = `mailto:contact@cp-coaching.fr?subject=${encodeURIComponent('Devis cours en entreprise')}&body=${encodeURIComponent(
  [
    'Bonjour Charles, je souhaite un devis pour des cours en entreprise.',
    '',
    'Entreprise et adresse : ',
    'Nombre de participants : ',
    'Espace disponible : ',
    'Jours et horaires souhaités : ',
  ].join('\r\n'),
)}`

function OfferCard({ offer, children }: { offer: Offer; children?: ReactNode }) {
  return (
    <li className="flex flex-col rounded-2xl border border-border/70 bg-card p-6 sm:p-8">
      <h3 className="text-lg font-semibold">{offer.title}</h3>
      <p className="mt-2 text-base leading-relaxed text-muted-foreground">{offer.forWhom}</p>
      <p className="mt-6 flex flex-col gap-1">
        {offer.pricePrefix && <span className="text-base">{offer.pricePrefix}</span>}
        <span className="font-serif text-4xl text-primary">{offer.price}</span>
        <span className="text-base">{offer.unit}</span>
      </p>
      {offer.secondPrice && <p className="mt-2 text-base font-medium">{offer.secondPrice}</p>}
      <ul className="mt-6 flex flex-col gap-3 border-t border-border/70 pt-6 text-base leading-relaxed text-muted-foreground">
        {offer.includes.map((item) => (
          <li key={item} className="flex gap-3">
            <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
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
      {children}
    </li>
  )
}

const GOOD_TO_KNOW = [
  'Prix en euros, TVA non applicable : vous payez le montant affiché.',
  'Le premier mois en ligne coûte plus cher, car il comprend la création de votre programme. Ensuite, Charles l’adapte.',
  'Autour de Nice, un supplément de déplacement peut s’ajouter. Il vous est toujours annoncé avant.',
  'Le coaching en ligne est réservé aux adultes. Les mineurs sont acceptés en personne, en séance individuelle ou à deux, avec l’accord écrit d’un parent et un avis médical favorable.',
  'Avant de commencer, vous répondez à quelques questions de santé, avec votre accord. Un avis médical peut vous être demandé.',
  'Rien ne s’achète sur ce site. Les conditions vous sont remises par écrit avant tout achat : validité des 10 séances, report, arrêt et délai de 14 jours pour changer d’avis.',
]

export function PricingPage() {
  useEffect(() => {
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const previous = { title: document.title, href: canonical?.href, description: description?.content }
    document.title = 'Offres et tarifs — Coach sportif à Nice et en ligne | Charles Pennone'
    if (canonical) canonical.href = 'https://cp-coaching.fr/tarifs'
    if (description) {
      description.content =
        'Tarifs de Charles Pennone, coach sportif à Nice : séance individuelle, à deux, petit groupe, entreprise, et programmes en ligne avec ou sans suivi. Bilan offert.'
    }
    window.scrollTo(0, 0)
    return () => {
      document.title = previous.title
      if (canonical && previous.href) canonical.href = previous.href
      if (description && previous.description) description.content = previous.description
    }
  }, [])

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-8 sm:px-10">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Charles Pennone
        </Link>
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          Espace client
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </header>

      <main className="mx-auto max-w-5xl px-6 sm:px-10">
        <div className="max-w-2xl pt-8 pb-16">
          <h1 className="font-serif text-4xl leading-tight font-light text-balance sm:text-5xl">Offres et tarifs</h1>
          <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
            En personne à Nice ou en ligne, tout commence par un bilan offert de 15 à 30 minutes, par téléphone. Charles
            vous conseille ensuite la formule qui vous convient.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row">
            <WhatsAppButton />
          </div>
        </div>

        <section className="border-t border-border/70 py-16">
          <h2 className="font-serif text-2xl leading-snug sm:text-3xl">En personne, à Nice</h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Chez vous, en extérieur, à votre hôtel, ou dans votre salle si elle accepte les coachs extérieurs.
          </p>
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {IN_PERSON.map((offer) => (
              <OfferCard key={offer.title} offer={offer} />
            ))}
          </ul>
        </section>

        <section className="border-t border-border/70 py-16">
          <h2 className="font-serif text-2xl leading-snug sm:text-3xl">En ligne, partout en France</h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Un programme fait pour vous, sur votre téléphone. Réservé aux adultes.
          </p>
          <ul className="mt-10 grid gap-6 md:grid-cols-2">
            {ONLINE.map((offer) => (
              <OfferCard key={offer.title} offer={offer} />
            ))}
          </ul>
        </section>

        <section className="border-t border-border/70 py-16">
          <h2 className="font-serif text-2xl leading-snug sm:text-3xl">Pour les entreprises</h2>
          <ul className="mt-10 grid gap-6 md:grid-cols-2">
            <OfferCard offer={COMPANY}>
              <a
                href={COMPANY_HREF}
                className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-border px-6 text-base font-medium transition-colors hover:border-primary hover:text-primary"
              >
                <Mail className="size-4" aria-hidden />
                Demander un devis
              </a>
            </OfferCard>
          </ul>
        </section>

        <section className="border-t border-border/70 py-16">
          <h2 className="font-serif text-2xl leading-snug sm:text-3xl">Bon à savoir</h2>
          <ul className="mt-6 flex max-w-2xl list-disc flex-col gap-3 pl-5 text-base leading-relaxed text-muted-foreground">
            {GOOD_TO_KNOW.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="border-t border-border/70 py-16 sm:py-24">
          <h2 className="mb-8 font-serif text-3xl leading-tight font-light text-balance sm:text-4xl">
            Vous hésitez&nbsp;?{' '}
            <span className="whitespace-nowrap">Parlez-en</span> avec Charles.
          </h2>
          <ContactButtons />
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
