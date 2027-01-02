import { useState } from 'react'
import { Mail } from 'lucide-react'
import { BilanForm } from '@/components/site/BilanForm'
import { OfferCard } from '@/components/site/OfferList'
import { PageHeading, SiteShell } from '@/components/site/SiteShell'
import { usePublicPage } from '@/hooks/usePublicPage'
import { emailHref, EMPTY_REQUEST, goToBilan, type BilanRequest } from '@/lib/contact'
import { COMPANY, IN_PERSON, ONLINE, type Offer } from '@/lib/offers'

const COMPANY_HREF = emailHref(
  'Devis cours en entreprise',
  [
    'Bonjour Charles, je souhaite un devis pour des cours en entreprise.',
    '',
    'Entreprise et adresse : ',
    'Nombre de participants : ',
    'Espace disponible : ',
    'Jours et horaires souhaités : ',
  ].join('\n'),
)

const GOOD_TO_KNOW = [
  'Prix en euros, TVA non applicable : vous payez le montant affiché.',
  'Le premier mois en ligne coûte plus cher, car il comprend la création de votre programme. Ensuite, je l’adapte.',
  'Hors de Nice, un supplément de déplacement peut s’ajouter. Il vous est toujours annoncé avant.',
  'Le coaching en ligne est réservé aux adultes. Les mineurs sont acceptés en personne, en séance individuelle ou à deux, avec l’accord écrit d’un parent et un avis médical favorable.',
  'Avant de commencer, vous répondez à quelques questions de santé, avec votre accord. Un avis médical peut vous être demandé.',
  'Rien ne s’achète sur ce site. Les conditions vous sont remises par écrit avant tout achat : validité des 10 séances, report, arrêt et délai de 14 jours pour changer d’avis.',
]

const TITLE = 'titre text-[clamp(1.6rem,3.2vw,2.4rem)] leading-[1.06] text-balance'

export function PricingPage() {
  usePublicPage({
    title: 'Tarifs coach sportif à Nice et en ligne | CP Coaching',
    path: '/tarifs',
    description:
      'Tarifs de Charles Pennone, coach sportif à Nice : séance individuelle, à deux, petit groupe, entreprise, et programmes en ligne avec ou sans suivi. Bilan offert.',
  })
  const [request, setRequest] = useState<BilanRequest>(EMPTY_REQUEST)

  const choose = (offer: Offer) => (
    <button
      type="button"
      className="bouton-trait"
      onClick={() => {
        setRequest((current) => ({ ...current, offer: offer.title }))
        goToBilan()
      }}
    >
      Choisir<span className="sr-only"> : {offer.title}</span>
    </button>
  )

  return (
    <SiteShell>
      <PageHeading title="Offres et tarifs">
        <p>
          En personne de Cannes aux portes de Monaco, ou en ligne, tout commence par un bilan offert de 15 à 30 minutes, par téléphone. Je vous conseille
          ensuite la formule qui vous convient.
        </p>
      </PageHeading>

      <section className="site-width py-14 sm:py-20">
        <h2 className={TITLE}>En personne, de Cannes aux portes de Monaco</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Chez vous, dans votre entreprise, ou dans votre salle si elle accepte les coachs extérieurs. Les petits groupes ont lieu à Nice.
        </p>
        <ul className="mt-8 grid gap-5 lg:grid-cols-3">
          {IN_PERSON.map((offer, index) => (
            <OfferCard key={offer.title} offer={offer} strong={index === 0}>
              {choose(offer)}
            </OfferCard>
          ))}
        </ul>
      </section>

      <section className="border-t">
        <div className="site-width py-14 sm:py-20">
          <h2 className={TITLE}>En ligne, partout en France</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Un programme fait pour vous, sur votre téléphone. Réservé aux adultes.
          </p>
          <ul className="mt-8 grid gap-5 lg:grid-cols-2">
            {ONLINE.map((offer, index) => (
              <OfferCard key={offer.title} offer={offer} strong={index === 0}>
                {choose(offer)}
              </OfferCard>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t">
        <div className="site-width grid gap-10 py-14 sm:py-20 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className={TITLE}>Pour les entreprises</h2>
            <ul className="mt-8">
              <OfferCard offer={COMPANY}>
                <a href={COMPANY_HREF} className="bouton-trait">
                  <Mail className="size-5" aria-hidden />
                  Demander un devis
                </a>
              </OfferCard>
            </ul>
          </div>
          <div>
            <h2 className={TITLE}>Bon à savoir</h2>
            <ul className="mt-8 flex list-disc flex-col gap-3 pl-5 text-base marker:text-gold-text">
              {GOOD_TO_KNOW.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <BilanForm request={request} onChange={setRequest} />
    </SiteShell>
  )
}
