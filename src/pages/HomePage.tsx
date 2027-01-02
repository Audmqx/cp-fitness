import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { ClientAreaVideo } from '@/components/ClientAreaVideo'
import { BilanForm } from '@/components/site/BilanForm'
import { OfferCard } from '@/components/site/OfferList'
import { SiteShell } from '@/components/site/SiteShell'
import { usePublicPage } from '@/hooks/usePublicPage'
import { EMPTY_REQUEST, goToBilan, SITUATIONS, type BilanRequest } from '@/lib/contact'
import { IN_PERSON, ONLINE } from '@/lib/offers'
import { cn } from '@/lib/utils'

const START_POINTS = [
  {
    label: 'Je débute',
    text: 'On commence par des mouvements simples et des charges légères. Vous apprenez les bons gestes avant de chercher à en faire plus.',
  },
  {
    label: 'Je stagne',
    text: 'On regarde ce que vous faites déjà, puis on remet de l’ordre : les bons exercices, le bon nombre de séries, et une progression notée à chaque séance.',
  },
  {
    label: 'Je reprends',
    text: 'On repart plus bas que votre ancien niveau, volontairement. On remonte ensuite par étapes, selon votre forme et votre emploi du temps. Après une blessure ou une opération, il faut d’abord l’accord de votre médecin.',
  },
]

const EXERCISES = [
  {
    name: 'S’asseoir et se relever d’une chaise',
    sets: '2 séries de 8 à 10',
    why: 'Renforcer les cuisses et les fessiers avec un geste de tous les jours.',
    cue: 'Une chaise stable, calée contre un mur. Descendre en 3 secondes, les pieds à plat.',
    mistake: 'Se laisser tomber sur la chaise.',
  },
  {
    name: 'Pompes au mur',
    sets: '2 séries de 8 à 12',
    why: 'Travailler les pectoraux, les épaules et les triceps sans se mettre en difficulté.',
    cue: 'Corps droit de la tête aux talons, coudes à environ 45° du buste.',
    mistake: 'Creuser le bas du dos.',
  },
  {
    name: 'Pont de fessiers au sol',
    sets: '2 séries de 10 à 12',
    why: 'Solliciter les fessiers et l’arrière des cuisses.',
    cue: 'Monter en serrant les fessiers, pause d’une seconde en haut.',
    mistake: 'Monter trop haut et creuser le bas du dos.',
  },
]

// Exemple fictif : 3 séries de 8 à 12 au développé couché haltères.
const LOAD_STEPS = [
  { load: '12 kg', reps: [10, 9, 8] },
  { load: '12 kg', reps: [11, 10, 9] },
  { load: '12 kg', reps: [12, 11, 10] },
  { load: '12 kg', reps: [12, 12, 12] },
  { load: '14 kg', reps: [8, 8, 8], up: true },
]

const ABOUT = [
  { title: 'Diplôme', text: 'BPJEPS, haltéro-musculation et cours collectifs' },
  { title: 'Spécialités', text: 'Prise de muscle et transformation physique' },
  {
    title: 'Lieux',
    text: 'Nice et alentours : chez vous, en extérieur, à votre hôtel, en entreprise, ou dans votre salle si elle l’autorise. Et en ligne, partout en France.',
  },
]

const CLIENT_AREA = [
  { title: 'Votre semaine est prête', text: 'Vous ouvrez, vous voyez la séance du jour, vous commencez.' },
  { title: 'Chaque série se valide d’un geste', text: 'Le repos se lance tout seul et vos charges sont gardées, même sans réseau.' },
  { title: 'Votre coach voit vos séances', text: 'Vos charges et votre ressenti me sont transmis, pour ajuster la suite selon votre formule.' },
]

const STEPS = [
  { title: 'Vous m’écrivez', text: 'Par WhatsApp ou par e-mail. Le message est déjà préparé.' },
  { title: 'Je vous appelle', text: '15 à 30 minutes pour parler de votre objectif, de votre niveau et de votre emploi du temps.' },
  { title: 'Je vous propose une formule', text: 'Vous connaissez le prix et le contenu. Vous êtes libre de dire non.' },
  { title: 'On commence', text: 'La première séance sert aussi à mesurer votre point de départ.' },
]

const FAQ = [
  {
    question: 'Je débute, est-ce fait pour moi ?',
    answer: 'Oui. Le programme part de votre niveau, même si vous n’avez jamais touché un haltère.',
  },
  {
    question: 'Comment se passe le bilan offert ?',
    answer:
      'Par téléphone, sur rendez-vous. Vous envoyez un message, on choisit une heure ensemble, puis je vous appelle. Pour parler de votre santé, je vous envoie d’abord un lien pour recueillir votre accord. Je vous explique ensuite l’accompagnement qui vous correspond. Vous restez libre de donner suite ou non.',
  },
  {
    question: 'Où se passent les séances ?',
    answer:
      'À Nice et dans ses alentours : chez vous, en extérieur, à votre hôtel, ou dans votre salle si elle accepte les coachs extérieurs.',
  },
  {
    question: 'Comment se passe le coaching en ligne ?',
    answer:
      'Après votre bilan, je crée votre programme et vous le retrouvez dans votre espace client, sur votre téléphone. Vous le suivez seul, ou avec le suivi : un appel chaque semaine, la correction de vos vidéos et un bilan en fin de mois. Le coaching en ligne est réservé aux adultes.',
  },
  {
    question: 'Acceptez-vous les moins de 18 ans ?',
    answer:
      'Oui, en personne, au cas par cas, en séance individuelle ou à deux. Un parent signe le contrat et donne son accord écrit. Je demande aussi un avis médical favorable avant la première séance : c’est une précaution que j’ai choisie. Un parent peut assister aux séances.',
  },
  {
    question: 'J’ai une douleur ou un problème de santé, que faire ?',
    answer:
      'Parlons-en avant la première séance, de préférence pendant l’appel. En cas de maladie, de traitement, de grossesse, de blessure ou d’opération récente, je vous demanderai un avis médical avant de commencer. Si une gêne apparaît pendant le suivi, arrêtez l’exercice et prévenez-moi. Si elle revient ou empire, consultez un médecin. Une douleur dans la poitrine, un malaise, un vertige ou un essoufflement inhabituel : arrêtez la séance et consultez un médecin sans attendre. Je ne pose pas de diagnostic et je ne remplace pas un professionnel de santé.',
  },
]

const SECTION = 'py-13 sm:py-24'

function Title({ children }: { children: ReactNode }) {
  return <h2 className="titre text-[clamp(1.75rem,3.6vw,2.75rem)] leading-[1.05] text-balance">{children}</h2>
}

export function HomePage() {
  usePublicPage({ title: 'Coach sportif à Nice, à domicile et en ligne | CP Coaching', path: '/' })
  const [request, setRequest] = useState<BilanRequest>(EMPTY_REQUEST)

  return (
    <SiteShell overNavy>
      <Hero />
      <StartPoint onChoose={(index) => setRequest((current) => ({ ...current, situation: SITUATIONS[index] }))} />
      <Method />
      <LoadProgress />
      <About />
      <Offers
        onChoose={(offer) => {
          setRequest((current) => ({ ...current, offer }))
          goToBilan()
        }}
      />
      <ClientArea />
      <Steps />
      <Faq />
      <BilanForm request={request} onChange={setRequest} />
      <StickyBilan />
    </SiteShell>
  )
}

function Hero() {
  return (
    <div id="haut" className="elan relative isolate sm:-mt-20 sm:pt-20">
      <div className="site-width grid items-center gap-8 pt-3 pb-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-20 lg:pt-6 lg:pb-16">
        <div>
          <h1 className="titre text-[clamp(1.7rem,3.9vw,3.1rem)] leading-[1.04]">
            <span className="block text-balance">Votre coach à Nice.</span>{' '}
            <span className="block text-balance">Votre programme dans la poche.</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-snug sm:mt-5 sm:text-[19px] sm:leading-relaxed">
            Je suis Charles Pennone, coach sportif diplômé. Je viens chez vous, en extérieur ou à votre hôtel, ou je vous suis en
            ligne.
          </p>
          <p className="mt-2 text-sm font-semibold tracking-tight sm:mt-3 sm:text-base">Prise de muscle, perte de poids, remise en forme</p>
          <div className="mt-4 sm:mt-7">
            <a href="#bilan" className="bouton-elan w-full sm:w-auto">
              Demander mon bilan offert
            </a>
            <p className="mt-2 text-center text-[15px] sm:text-left">Un appel de 15 à 30 minutes, sans engagement.</p>
          </div>
        </div>
        <figure className="mx-auto w-full max-w-[460px]">
          <ClientAreaVideo />
        </figure>
      </div>
    </div>
  )
}

function StartPoint({ onChoose }: { onChoose: (index: number) => void }) {
  const [selected, setSelected] = useState<number | null>(null)
  return (
    <section className={SECTION}>
      <div className="site-width grid gap-8 lg:grid-cols-2 lg:items-end lg:gap-16">
        <div>
          <Title>
            Où en <span className="whitespace-nowrap">êtes-vous</span> aujourd’hui ?
          </Title>
          <div className="mt-7 flex flex-wrap gap-2 sm:gap-2.5" role="group" aria-label="Votre situation">
            {START_POINTS.map(({ label }, index) => (
              <button
                key={label}
                type="button"
                aria-pressed={index === selected}
                onClick={() => {
                  setSelected(index)
                  onChoose(index)
                }}
                className={cn('bouton-trait px-3 sm:px-5', index === selected && 'bg-foreground text-background')}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className="max-w-xl text-xl leading-normal lg:min-h-36" aria-live="polite">
          {selected === null
            ? 'Débutant, bloqué ou de retour après une pause : le programme part de là où vous en êtes. Choisissez votre situation, je vous dis comment on commence.'
            : START_POINTS[selected].text}
        </p>
      </div>
    </section>
  )
}

function Method() {
  const [all, setAll] = useState(false)
  return (
    <section id="methode" className={cn(SECTION, 'bg-muted')}>
      <div className="site-width">
        <Title>Chaque exercice a une raison</Title>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Un programme, ce n’est pas une liste d’exercices. Voici comment je vous les explique, avec trois exercices pour débuter.
          Avant de commencer, 5 minutes d’échauffement (marche sur place, puis quelques répétitions faciles), puis environ une minute de repos entre les séries.
        </p>
        <ul className="mt-10 border-t-2 border-foreground">
          {EXERCISES.map((exercise, index) => (
            <li
              key={exercise.name}
              className={cn('grid gap-3 border-b py-6 lg:grid-cols-[1.1fr_1fr_1fr_1fr] lg:gap-7', index > 0 && !all && 'max-lg:hidden')}
            >
              <div>
                <h3 className="text-xl leading-snug font-bold">{exercise.name}</h3>
                <p className="mt-1 text-muted-foreground">{exercise.sets}</p>
              </div>
              {[
                ['Pourquoi', exercise.why],
                ['Le repère', exercise.cue],
                ['L’erreur fréquente', exercise.mistake],
              ].map(([title, text]) => (
                <dl key={title} className="text-base">
                  <dt className="font-bold">{title}</dt>
                  <dd className="text-muted-foreground">{text}</dd>
                </dl>
              ))}
            </li>
          ))}
        </ul>
        {all ? null : (
          <button type="button" className="bouton-trait mt-6 lg:hidden" onClick={() => setAll(true)}>
            Voir deux autres exercices
          </button>
        )}
        <p className="mt-6 max-w-3xl text-base text-muted-foreground">
          Exemple général pour un adulte en bonne santé. En cas de maladie, de traitement, de grossesse, d’accouchement récent, de
          blessure ou d’opération récente, demandez d’abord l’avis de votre médecin. Une douleur ou une gêne : arrêtez l’exercice,
          et consultez un médecin si elle revient ou empire. Une douleur dans la poitrine, un malaise, un vertige ou un
          essoufflement inhabituel : arrêtez la séance et consultez un médecin sans attendre.
        </p>
      </div>
    </section>
  )
}

function LoadProgress() {
  return (
    <section className="bg-[linear-gradient(var(--muted)_50%,var(--background)_50%)]">
      <div className="nuit pente bg-background py-20 sm:py-32">
        <div className="site-width grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-end lg:gap-16">
          <div>
            <Title>On augmente la charge au bon moment</Title>
            <p className="mt-4 text-lg text-muted-foreground">
              Quand les trois séries atteignent 12 répétitions propres, sans douleur, on passe au poids suivant. Si vous tombez
              sous 8, on revient au poids précédent, le temps de consolider.
            </p>
          </div>
          <div>
            <ol className="grid grid-cols-5 gap-2 pr-6 tabular-nums max-sm:gap-1 sm:gap-3 sm:pr-10">
              {LOAD_STEPS.map(({ load, reps, up }, index) => (
                <li key={index} className="flex flex-col gap-2.5 text-xs whitespace-nowrap leading-snug sm:text-[15px]">
                  <span className="flex h-52 items-end" aria-hidden>
                    <span
                      className={cn('w-full origin-bottom -skew-x-[13deg]', up ? 'bg-primary' : 'bg-[#4a6391]')}
                      style={{ height: `${reps.reduce((sum, count) => sum + count, 0) * 5.7}px` }}
                    />
                  </span>
                  <span>
                    Séance {index + 1}
                    <strong className="block text-lg sm:text-[22px]">{load}</strong>
                    {reps.join(', ')}
                    {up ? <span className="block text-gold-text">+2 kg</span> : null}
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-base text-muted-foreground">
              La hauteur montre le total des répétitions. Exemple fictif : développé couché haltères, 3 séries de 8 à 12, poids par haltère. En
              réalité, cela prend souvent plus de séances, et il est normal de stagner par moments.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

function About() {
  return (
    <section className={SECTION}>
      <div className="site-width grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
        <h2 className="titre text-[clamp(1.6rem,3vw,2.4rem)] leading-[1.14] text-pretty">
          Je m’appelle Charles. Mon travail, c’est de vous apprendre à bien vous entraîner, et d’ajuster le programme à votre vie.
        </h2>
        <dl className="flex flex-col gap-4">
          {ABOUT.map(({ title, text }) => (
            <div key={title} className="border-l-4 border-primary pl-4">
              <dt className="font-bold">{title}</dt>
              <dd className="text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

const PLACES = [
  { id: 'nice', label: 'À Nice', offers: IN_PERSON },
  { id: 'en-ligne', label: 'En ligne', offers: ONLINE },
]

function Offers({ onChoose }: { onChoose: (offer: string) => void }) {
  const [place, setPlace] = useState(0)
  const { offers } = PLACES[place]
  return (
    <section id="formules" className={cn(SECTION, 'border-t')}>
      <div className="site-width">
        <Title>Choisissez votre façon de vous entraîner</Title>
        <div className="mt-7 inline-flex gap-2.5" role="group" aria-label="Où vous entraîner">
          {PLACES.map(({ id, label }, index) => (
            <button
              key={id}
              type="button"
              aria-pressed={index === place}
              onClick={() => setPlace(index)}
              className={cn('bouton-trait', index === place && 'bg-foreground text-background')}
            >
              {label}
            </button>
          ))}
        </div>
        <ul className={cn('mt-8 grid gap-5', offers.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2')}>
          {offers.map((offer, index) => (
            <OfferCard key={offer.title} offer={offer} strong={index === 0} short>
              <button type="button" className="bouton-trait" onClick={() => onChoose(offer.title)}>
                Choisir<span className="sr-only"> : {offer.title}</span>
              </button>
            </OfferCard>
          ))}
        </ul>
        <p className="mt-7 max-w-3xl text-base text-muted-foreground">
          Prix en euros, TVA non applicable. Autour de Nice, un supplément de déplacement est possible, toujours annoncé avant.
          Rien ne s’achète sur ce site : les conditions vous sont remises par écrit avant tout achat.
        </p>
        <Link to="/tarifs" className="mt-2 inline-flex min-h-11 items-center font-bold underline underline-offset-4">
          Voir tout ce qui est compris, et les cours en entreprise
        </Link>
      </div>
    </section>
  )
}

function ClientArea() {
  return (
    <section className={cn(SECTION, 'bg-muted')}>
      <div className="site-width">
        <Title>Votre programme vous suit entre les séances</Title>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Votre espace client s’ouvre sur votre téléphone. Il est inclus avec les 10 séances individuelles ou à deux, et avec les
          programmes en ligne.
        </p>
        <Columns items={CLIENT_AREA} className="lg:grid-cols-3" />
      </div>
    </section>
  )
}

function Steps() {
  return (
    <section className={SECTION}>
      <div className="site-width">
        <Title>Du premier message à la première séance</Title>
        <Columns items={STEPS} className="sm:grid-cols-2 lg:grid-cols-4" ordered />
      </div>
    </section>
  )
}

function Columns({ items, className, ordered }: { items: { title: string; text: string }[]; className: string; ordered?: boolean }) {
  const List = ordered ? 'ol' : 'ul'
  return (
    <List className={cn('mt-9 grid gap-6 lg:gap-8', className)}>
      {items.map(({ title, text }) => (
        <li key={title} className="border-t-4 border-primary pt-4">
          <h3 className="text-xl leading-snug font-bold">{title}</h3>
          <p className="mt-1.5 text-muted-foreground">{text}</p>
        </li>
      ))}
    </List>
  )
}

function Faq() {
  return (
    <section className={cn(SECTION, 'border-t')}>
      <div className="site-width grid gap-6 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
        <Title>Vos questions</Title>
        <div>
          {FAQ.map(({ question, answer }) => (
            <details key={question} className="group border-b">
              <summary className="flex min-h-15 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg leading-snug font-bold [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="max-w-2xl pb-6 text-muted-foreground">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

/** Sur téléphone : le bouton reste sous la main entre le premier écran et le formulaire. */
function StickyBilan() {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const visible = new Set<Element>()
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target)
        else visible.delete(entry.target)
      }
      setShown(visible.size === 0)
    })
    for (const element of [document.getElementById('haut'), document.getElementById('bilan'), document.querySelector('footer')]) {
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [])

  return (
    <div
      className={cn(
        'fixed inset-x-0 bottom-0 z-20 border-t bg-background px-4 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] transition-transform motion-reduce:transition-none sm:hidden',
        !shown && 'invisible translate-y-full',
      )}
    >
      <a href="#bilan" className="bouton-elan w-full">
        Demander mon bilan offert
      </a>
    </div>
  )
}
