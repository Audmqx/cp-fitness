import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowUpRight, Clock, Play } from 'lucide-react'
import { SiteFooter } from '@/components/SiteFooter'

declare global {
  interface Window {
    instgrm?: { Embeds: { process: () => void } }
  }
}

interface Recipe {
  shortcode: string
  day: string
  title: string
  ingredients: string[]
  time: string
}

const RECIPES: Recipe[] = [
  {
    shortcode: 'DV9uVEADOJi',
    day: 'Jour 66/66',
    title: 'Croque Madame',
    ingredients: ['1 œuf', 'De la tomate', '2 tranches de pain complet ou de seigle', '1 tranche de jambon', '1 tranche de fromage'],
    time: '15 min à 180°',
  },
  {
    shortcode: 'DV6jTYzDLFo',
    day: 'Jour 65/66',
    title: 'Bowl cake pomme cannelle',
    ingredients: ['1 œuf', "6 c. à soupe de flocons d'avoine", '1 c. à café de levure chimique', '1 pomme', 'Cannelle', "Sirop d'érable"],
    time: '2 min au micro-ondes',
  },
  {
    shortcode: 'DVzIn4xDK3l',
    day: 'Jour 64/66',
    title: 'Toast protéiné',
    ingredients: ['130g de cottage cheese', '1 œuf', 'La garniture de votre choix'],
    time: '12-15 min à 180°',
  },
  {
    shortcode: 'DVuFDhADE8O',
    day: 'Jour 63/66',
    title: 'Overnight pistache chocolat protéiné',
    ingredients: [
      "30g de flocons d'avoine",
      '200ml de lait',
      '100g de fromage blanc 0%',
      '1 scoop de whey',
      'Graines de chia',
      'Pistaches',
      'Chocolat noir 80%',
    ],
    time: 'Une nuit au frigo (ou 4h)',
  },
  {
    shortcode: 'DVpEabGjLCo',
    day: 'Jour 62/66',
    title: 'Cookies moelleux pommes & cannelle',
    ingredients: ['2 pommes', '2 œufs', "1 c. à soupe d'huile de coco", 'Cannelle', 'Levure chimique', "25g de flocons d'avoine", '25g de farine'],
    time: '14-17 min à 180°',
  },
  {
    shortcode: 'DVl5CPZjEOk',
    day: 'Jour 61/66',
    title: 'Wrap avocat',
    ingredients: ['1 avocat', '3 œufs', '100g de cottage cheese', 'Garniture de votre choix'],
    time: '12-15 min à 180°',
  },
  {
    shortcode: 'DVhTOyADIl7',
    day: 'Jour 60/66',
    title: 'Moelleux crème de riz',
    ingredients: ['1 scoop de crème de riz', '1 scoop de whey isolat chocolat', 'Du lait', 'Garniture de votre choix'],
    time: '45 sec – 1 min',
  },
  {
    shortcode: 'DVeSC8KDDqA',
    day: 'Jour 59/66',
    title: 'Snickers maison',
    ingredients: ['1 banane', 'Beurre de cacahuète', 'Chocolat', 'Pistaches (ou autre oléagineux)'],
    time: 'Sans cuisson',
  },
  {
    shortcode: 'DUraa15CO0B',
    day: 'Jour 42/66',
    title: "Porridge banane & chocolat au four",
    ingredients: [
      "250g de flocons d'avoine",
      '50cl de lait (au choix)',
      '2 bananes',
      '70g de copeaux de chocolat',
      '60g de whey',
      'Beurre de cacahuète et graines de sésame',
    ],
    time: '35 min à 180°',
  },
]

// Instagram dépose des cookies tiers : rien n'est chargé avant l'accord du visiteur.
function useInstagramEmbed(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const existing = document.querySelector('script[src="https://www.instagram.com/embed.js"]')
    if (existing) {
      window.instgrm?.Embeds.process()
      return
    }
    const script = document.createElement('script')
    script.src = 'https://www.instagram.com/embed.js'
    script.async = true
    script.onload = () => window.instgrm?.Embeds.process()
    document.body.appendChild(script)
  }, [enabled])
}

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
}

export function RecipesPage() {
  const [videosEnabled, setVideosEnabled] = useState(false)
  useInstagramEmbed(videosEnabled)

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-8 sm:px-10">
        <Link
          to="/"
          className="group flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
          Charles Pennone
        </Link>
        <Link
          to="/login"
          className="group flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          Espace client
          <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </header>

      <main className="mx-auto max-w-5xl px-6 pb-24 sm:px-10">
        <section className="py-12 sm:py-20">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="mb-6 text-xs font-semibold tracking-[0.3em] text-primary uppercase"
          >
            Gymshark66 — Une recette par jour
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="font-serif text-[clamp(2.5rem,7vw,5rem)] leading-[0.98] font-light tracking-tight text-balance"
          >
            Mes recettes.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground"
          >
            Simples, riches en protéines et faites maison — les recettes postées au fil du défi 66 jours, à
            retrouver et reproduire chez vous.
          </motion.p>
        </section>

        <div className="grid gap-16 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-20">
          {RECIPES.map((recipe, index) => (
            <motion.article
              key={recipe.shortcode}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.6, delay: (index % 2) * 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col"
            >
              <div className="mb-4 flex items-center gap-3">
                <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-primary uppercase">
                  {recipe.day}
                </span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="size-3" />
                  {recipe.time}
                </span>
              </div>
              <h2 className="font-serif text-2xl leading-snug font-light text-balance">{recipe.title}</h2>
              <ul className="mt-4 flex flex-col gap-1.5 text-sm text-muted-foreground">
                {recipe.ingredients.map((ingredient) => (
                  <li key={ingredient} className="flex gap-2">
                    <span className="text-primary/60">—</span>
                    {ingredient}
                  </li>
                ))}
              </ul>
              <div className="mt-6 overflow-hidden rounded-xl">
                {videosEnabled ? (
                  <blockquote
                    className="instagram-media"
                    data-instgrm-permalink={`https://www.instagram.com/reel/${recipe.shortcode}/`}
                    data-instgrm-version="14"
                    style={{ margin: 0 }}
                  >
                    <a
                      href={`https://www.instagram.com/reel/${recipe.shortcode}/`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-primary underline-offset-4 hover:underline"
                    >
                      Voir la vidéo sur Instagram
                    </a>
                  </blockquote>
                ) : (
                  <div className="flex flex-col items-start gap-4 rounded-xl border border-border bg-card p-6">
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Vidéo hébergée par Instagram, qui peut déposer des cookies.{' '}
                      <Link to="/confidentialite" className="text-primary underline underline-offset-4">
                        En savoir plus
                      </Link>
                    </p>
                    <button
                      type="button"
                      onClick={() => setVideosEnabled(true)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:border-primary hover:text-primary"
                    >
                      <Play className="size-4" aria-hidden />
                      Afficher les vidéos
                    </button>
                  </div>
                )}
              </div>
            </motion.article>
          ))}
        </div>

        <motion.div {...fadeUp} className="mt-24 border-t border-border/70 pt-10 text-center">
          <a
            href="https://www.instagram.com/charlesp.coaching/"
            target="_blank"
            rel="noreferrer"
            className="group inline-flex items-center gap-2 text-base font-medium text-foreground transition-colors hover:text-primary"
          >
            Toutes les recettes sur Instagram
            <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </motion.div>
      </main>

      <SiteFooter />
    </div>
  )
}
