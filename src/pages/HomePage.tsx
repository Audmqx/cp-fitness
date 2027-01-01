import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight, ChevronDown, History, Timer } from 'lucide-react'
import { BarbellIcon } from '@/components/BarbellIcon'
import { BrandMark } from '@/components/BrandMark'
import { ClientAreaVideo } from '@/components/ClientAreaVideo'
import { ContactButtons } from '@/components/ContactButtons'
import { SiteFooter } from '@/components/SiteFooter'
import { IN_PERSON, ONLINE } from '@/lib/offers'

// Trace une fibre en courbe douce (arcs alternés) plutôt qu'une ligne brisée — évoque un brin de fibre musculaire.
function buildFiberPath(x: number, amplitude: number, height: number, waves: number): string {
  const segments = waves * 2
  const segHeight = height / segments
  let d = `M${x},0`
  for (let i = 0; i < segments; i++) {
    const dir = i % 2 === 0 ? 1 : -1
    const cy = segHeight * i + segHeight * 0.5
    const ny = segHeight * (i + 1)
    d += ` Q${x + dir * amplitude},${cy} ${x},${ny}`
  }
  return d
}

const FIBERS = [
  { x: 40, amplitude: 10, waves: 5, width: 1, opacity: 0.18 },
  { x: 85, amplitude: 16, waves: 4, width: 1, opacity: 0.28 },
  { x: 130, amplitude: 9, waves: 6, width: 1, opacity: 0.15 },
  { x: 175, amplitude: 20, waves: 4, width: 1, opacity: 0.3 },
  { x: 220, amplitude: 12, waves: 5, width: 1, opacity: 0.18 },
  { x: 265, amplitude: 17, waves: 4, width: 1, opacity: 0.24 },
  { x: 310, amplitude: 9, waves: 6, width: 1, opacity: 0.13 },
  { x: 355, amplitude: 14, waves: 5, width: 1, opacity: 0.2 },
]

function MuscleFiberBackground() {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 sm:block"
      style={{ maskImage: 'linear-gradient(to right, transparent, black 55%)', WebkitMaskImage: 'linear-gradient(to right, transparent, black 55%)' }}
      animate={{ opacity: [0.85, 0.65, 0.85] }}
      transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2.5 }}
    >
      <svg viewBox="0 0 400 900" className="h-full w-full text-primary" fill="none" preserveAspectRatio="xMidYMid slice">
        {FIBERS.map((fiber, index) => (
          <motion.path
            key={fiber.x}
            d={buildFiberPath(fiber.x, fiber.amplitude, 900, fiber.waves)}
            stroke="currentColor"
            strokeWidth={fiber.width}
            strokeLinecap="round"
            fill="none"
            style={{ opacity: fiber.opacity }}
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 2.2, delay: index * 0.12, ease: [0.16, 1, 0.3, 1] }}
          />
        ))}
      </svg>
    </motion.div>
  )
}

const PILLARS = [
  {
    number: '01',
    title: 'Votre bilan offert',
    text: 'Un appel de 15 à 30 minutes, sur rendez-vous, pour parler de vos objectifs, de votre niveau et de vos contraintes.',
  },
  {
    number: '02',
    title: 'Votre programme sur mesure',
    text: 'Rien de générique. Avec les 10 séances ou en ligne, votre programme est créé pour vous, selon votre objectif et votre niveau.',
  },
  {
    number: '03',
    title: 'Vos séances',
    text: 'En personne avec Charles, ou en ligne dans votre espace client. Selon la formule, il vous suit et vous corrige chaque semaine.',
  },
]

const WAYS = [
  {
    title: 'En personne, à Nice',
    text: 'Seul, à deux ou en petit groupe : Charles vous guide et corrige vos mouvements pendant toute la séance.',
    price: IN_PERSON[0].price,
    priceDetail: 'la séance individuelle de 60 minutes',
  },
  {
    title: 'En ligne, partout en France',
    text: 'Un programme créé pour vous, à suivre dans votre espace client, seul ou avec un suivi chaque semaine.',
    price: ONLINE[0].price,
    priceDetail: `le premier mois, puis ${ONLINE[0].nextMonth} par mois si vous continuez`,
    priceNote: `Avec suivi : ${ONLINE[1].price}, puis ${ONLINE[1].nextMonth} par mois`,
  },
]

const ABOUT = [
  {
    title: 'Diplôme',
    text: 'BPJEPS, double option haltéro-musculation et cours collectifs.',
  },
  {
    title: 'Spécialités',
    text: 'Hypertrophie (prise de muscle) et transformation physique.',
  },
  {
    title: 'Lieux',
    text: 'À Nice et ses alentours : à domicile, en extérieur, en salle si elle l’autorise, ou à votre hôtel. Et en ligne, partout en France.',
  },
]

const CLIENT_AREA = [
  {
    icon: BarbellIcon,
    title: 'Votre programme sur votre téléphone',
    text: 'Exercices, séries, répétitions et temps de repos : tout est prêt avant de commencer.',
  },
  {
    icon: Timer,
    title: 'Un guide pendant la séance',
    text: 'Le minuteur de repos se lance après chaque série. Votre programme reste accessible même sans réseau.',
  },
  {
    icon: History,
    title: 'Un historique partagé avec votre coach',
    text: 'Vos charges, votre ressenti et vos commentaires lui sont transmis, pour ajuster la suite selon votre formule.',
  },
]

const FAQ = [
  {
    question: 'Je débute, est-ce fait pour moi ?',
    answer: 'Oui. L’accompagnement est ouvert à tous les niveaux et le programme est construit à partir du vôtre.',
  },
  {
    question: 'Comment se passe le bilan offert ?',
    answer:
      'Par téléphone, sur rendez-vous. Vous envoyez un message, vous choisissez une heure ensemble, puis Charles vous appelle. Vous échangez 15 à 30 minutes sur vos objectifs, votre niveau et vos disponibilités. Pour parler de votre santé, il vous envoie d’abord un lien pour recueillir votre accord. Il vous explique ensuite l’accompagnement qui vous correspond. Vous restez libre de donner suite ou non.',
  },
  {
    question: 'Où se déroulent les séances ?',
    answer:
      'À Nice et dans ses alentours : chez vous, en extérieur, à votre hôtel, ou dans votre salle si elle accepte les coachs extérieurs. Vous pouvez aussi être accompagné en ligne, partout en France.',
  },
  {
    question: 'Comment se passe le coaching en ligne ?',
    answer:
      'Après votre bilan, Charles crée votre programme et vous le retrouvez dans votre espace client, sur votre téléphone. Vous pouvez le suivre seul, ou choisir le suivi : un appel chaque semaine, la correction de vos vidéos et un bilan en fin de mois. Le coaching en ligne est réservé aux adultes.',
  },
  {
    question: 'Acceptez-vous les moins de 18 ans ?',
    answer:
      'Oui, en personne, au cas par cas, en séance individuelle ou à deux. Un parent signe le contrat et donne son accord écrit. Charles demande aussi un avis médical favorable avant la première séance : c’est une précaution qu’il a choisie. Un parent peut assister aux séances. Le coaching à distance est réservé aux adultes.',
  },
  {
    question: 'J’ai une blessure ou un problème de santé, que faire ?',
    answer:
      'Parlez-en avant la première séance, de préférence de vive voix. Selon votre situation, un avis médical pourra vous être demandé avant de commencer.',
  },
]

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const },
}

export function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-8 sm:px-10">
        <span className="flex items-center gap-3 text-xs leading-snug font-medium tracking-[0.2em] text-muted-foreground uppercase sm:text-sm">
          <BrandMark className="size-11" />
          Charles Pennone
        </span>
        <div className="flex shrink-0 items-center gap-4 sm:gap-6">
          <Link to="/tarifs" className="inline-flex min-h-11 items-center text-xs text-muted-foreground transition-colors hover:text-primary">
            Tarifs
          </Link>
          <Link to="/recettes" className="inline-flex min-h-11 items-center text-xs text-muted-foreground transition-colors hover:text-primary">
            <span className="hidden sm:inline">Mes recettes</span>
            <span className="sm:hidden">Recettes</span>
          </Link>
          <Link
            to="/login"
            className="group flex min-h-11 items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-primary"
          >
            Espace client
            <ArrowUpRight className="hidden size-3.5 sm:block transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 sm:px-10">
        <section className="grid grid-cols-1 items-center gap-12 pt-6 pb-16 sm:min-h-[80vh] sm:grid-cols-2 sm:gap-8 sm:py-16">
          <div>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="mb-6 text-xs font-semibold tracking-[0.15em] text-primary uppercase sm:tracking-[0.3em]"
            >
              Coach sportif — à Nice et en ligne
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="font-serif text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.04] font-light tracking-tight text-balance"
            >
              Transformez votre physique, avec un coach à vos côtés.
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="mt-8 max-w-lg text-lg leading-relaxed text-muted-foreground"
            >
              Prise de muscle, perte de poids ou remise en forme — quel que soit votre point
              de départ, Charles Pennone construit avec vous un programme exigeant et réaliste. Chez vous ou en extérieur à Nice, ou en ligne partout en France.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mt-10"
            >
              <ContactButtons />
            </motion.div>
          </div>
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          >
            <ClientAreaVideo />
          </motion.div>
        </section>

        <section className="border-t border-border/70 py-24">
          <motion.div {...fadeUp} className="mb-16 max-w-lg">
            <h2 className="font-serif text-2xl leading-snug text-balance sm:text-3xl">Comment ça se passe</h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Tout public, tout niveau : l&apos;approche s&apos;adapte à vous, jamais l&apos;inverse.
            </p>
          </motion.div>
          <div className="grid gap-12 sm:grid-cols-3 sm:gap-8">
            {PILLARS.map((pillar, index) => (
              <motion.div
                key={pillar.number}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.6, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="border-t border-border/70 pt-6"
              >
                <span className="font-serif text-sm text-primary">{pillar.number}</span>
                <h3 className="mt-3 text-lg font-semibold tracking-tight">{pillar.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{pillar.text}</p>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="border-t border-border/70 py-24">
          <motion.div {...fadeUp} className="mb-12 max-w-lg">
            <h2 className="font-serif text-2xl leading-snug text-balance sm:text-3xl">En personne ou en ligne</h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Le même coach et la même exigence. Vous choisissez la formule qui vous convient après votre bilan offert.
            </p>
          </motion.div>
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
            {WAYS.map((way) => (
              <motion.div key={way.title} {...fadeUp} className="flex flex-col rounded-2xl border border-border/70 bg-card p-6 sm:p-8">
                <h3 className="text-lg font-semibold">{way.title}</h3>
                <p className="mt-3 text-base leading-relaxed text-muted-foreground">{way.text}</p>
                <p className="mt-6 font-serif text-3xl text-primary">{way.price}</p>
                <p className="mt-1 text-base">{way.priceDetail}</p>
                {way.priceNote && <p className="mt-2 text-base text-muted-foreground">{way.priceNote}</p>}
              </motion.div>
            ))}
          </div>
          <Link
            to="/tarifs"
            className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-border px-6 text-base font-medium transition-colors hover:border-primary hover:text-primary"
          >
            Voir les offres et tarifs
            <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </section>

        <section className="border-t border-border/70 py-24">
          <motion.h2 {...fadeUp} className="mb-12 font-serif text-2xl leading-snug text-balance sm:text-3xl">
            Votre coach, Charles Pennone
          </motion.h2>
          <dl className="grid gap-10 sm:grid-cols-3 sm:gap-8">
            {ABOUT.map((item) => (
              <motion.div key={item.title} {...fadeUp}>
                <dt className="text-sm font-semibold text-primary">{item.title}</dt>
                <dd className="mt-3 text-base leading-relaxed text-foreground">{item.text}</dd>
              </motion.div>
            ))}
          </dl>
        </section>

        <section className="border-t border-border/70 py-24">
          <motion.div {...fadeUp} className="mb-12 max-w-lg">
            <h2 className="font-serif text-2xl leading-snug text-balance sm:text-3xl">
              Votre programme, toujours avec vous
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Votre espace client est inclus avec les 10 séances, seul ou à deux, et avec les programmes en ligne.
            </p>
          </motion.div>
          <ul className="grid gap-10 sm:grid-cols-3 sm:gap-8">
            {CLIENT_AREA.map((item) => (
              <motion.li key={item.title} {...fadeUp}>
                <span className="flex size-12 items-center justify-center rounded-xl border border-primary/30 bg-primary/5 text-primary">
                  <item.icon className="size-6" aria-hidden />
                </span>
                <h3 className="mt-4 text-lg leading-snug font-semibold text-balance">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
              </motion.li>
            ))}
          </ul>
        </section>

        <section className="border-t border-border/70 py-24">
          <motion.h2 {...fadeUp} className="mb-8 font-serif text-2xl leading-snug text-balance sm:text-3xl">
            Questions fréquentes
          </motion.h2>
          <div className="max-w-2xl">
            {FAQ.map((item) => (
              <details key={item.question} className="group border-b border-border/70">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-medium transition-colors hover:text-primary [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <ChevronDown
                    className="size-5 shrink-0 text-primary transition-transform group-open:rotate-180"
                    aria-hidden
                  />
                </summary>
                <p className="pb-6 text-base leading-relaxed text-muted-foreground">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="relative overflow-hidden border-t border-border/70 py-24 sm:py-32">
          <MuscleFiberBackground />
          <motion.h2
            {...fadeUp}
            className="relative z-10 max-w-2xl font-serif text-[clamp(2rem,5vw,3.5rem)] leading-[1.05] font-light text-balance"
          >
            Prêt à commencer&nbsp;?
          </motion.h2>
          <motion.div
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.1 }}
            className="relative z-10 mt-10"
          >
            <ContactButtons />
          </motion.div>
          <motion.div
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.2 }}
            className="relative z-10 mt-8"
          >
            <Link
              to="/login"
              className="group inline-flex items-center gap-2 text-base text-muted-foreground transition-colors hover:text-primary"
            >
              Déjà accompagné(e) — Espace client
              <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </motion.div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
