import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import charlesHeroVideo from '@/assets/charles-hero.mp4'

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
    title: 'Bilan complet',
    text: 'Anamnèse, objectifs, contraintes de vie et de santé — pour partir d’une lecture juste de votre situation.',
  },
  {
    number: '02',
    title: 'Programme sur-mesure',
    text: 'Rien de générique. Chaque séance est pensée, ajustée et affinée en fonction de vos progrès réels.',
  },
  {
    number: '03',
    title: 'Suivi rapproché',
    text: 'Coaching en présentiel, exigeant et attentif, jusqu’à l’atteinte du résultat visé.',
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
        <span className="text-sm font-medium tracking-[0.2em] text-muted-foreground uppercase">Charles Pennone</span>
        <div className="flex items-center gap-6">
          <Link to="/recettes" className="text-sm text-muted-foreground transition-colors hover:text-primary">
            Mes recettes
          </Link>
          <Link
            to="/login"
            className="group flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
          >
            Espace client
            <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 sm:px-10">
        <section className="grid min-h-[80vh] grid-cols-1 items-center gap-12 py-16 sm:grid-cols-2 sm:gap-8">
          <div>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="mb-6 text-xs font-semibold tracking-[0.3em] text-primary uppercase"
            >
              Coaching sportif — Présentiel
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="font-serif text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.04] font-light tracking-tight text-balance"
            >
              Un accompagnement sportif, taillé pour vous.
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="mt-8 max-w-lg text-lg leading-relaxed text-muted-foreground"
            >
              Perte de poids, prise de force, remise en forme ou préparation spécifique — quel que soit votre point de
              départ, Charles Pennone construit avec vous un programme exigeant, réaliste, et suivi de près.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mt-10"
            >
              <a
                href="mailto:contact@cp-coaching.fr"
                className="group inline-flex items-center gap-2 border-b border-primary/40 pb-1 text-base font-medium text-foreground transition-colors hover:border-primary"
              >
                Prendre contact
                <ArrowUpRight className="size-4 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </motion.div>
          </div>
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="relative order-first aspect-[4/5] overflow-hidden rounded-2xl sm:order-none"
          >
            <video
              src={charlesHeroVideo}
              className="h-full w-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{ boxShadow: 'inset 0 0 60px 10px oklch(0.17 0.014 265 / 0.35)' }}
            />
          </motion.div>
        </section>

        <section className="border-t border-border/70 py-24">
          <motion.p {...fadeUp} className="mb-16 max-w-md font-serif text-2xl leading-snug text-balance sm:text-3xl">
            Tout public, tout niveau — l&apos;approche s&apos;adapte à vous, jamais l&apos;inverse.
          </motion.p>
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
            className="relative z-10 mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8"
          >
            <a
              href="mailto:contact@cp-coaching.fr"
              className="group inline-flex items-center gap-2 text-base font-medium text-foreground transition-colors hover:text-primary"
            >
              contact@cp-coaching.fr
              <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
            <span className="hidden text-border sm:inline">/</span>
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

      <footer className="mx-auto max-w-5xl px-6 py-10 sm:px-10">
        <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} Charles Pennone — Coaching sportif</p>
      </footer>
    </div>
  )
}
