import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, Play } from 'lucide-react'
import { PageHeading, SiteShell } from '@/components/site/SiteShell'
import { usePublicPage } from '@/hooks/usePublicPage'

declare global {
  interface Window {
    instgrm?: { Embeds: { process: () => void } }
  }
}

interface Recipe {
  shortcode: string
  title: string
  ingredients: string[]
  time: string
}

const RECIPES: Recipe[] = [
  {
    shortcode: 'DV9uVEADOJi',
    title: 'Croque Madame',
    ingredients: ['1 œuf', 'De la tomate', '2 tranches de pain complet ou de seigle', '1 tranche de jambon', '1 tranche de fromage'],
    time: '15 min à 180°',
  },
  {
    shortcode: 'DV6jTYzDLFo',
    title: 'Bowl cake pomme cannelle',
    ingredients: ['1 œuf', "6 c. à soupe de flocons d'avoine", '1 c. à café de levure chimique', '1 pomme', 'Cannelle', "Sirop d'érable"],
    time: '2 min au micro-ondes',
  },
  {
    shortcode: 'DVzIn4xDK3l',
    title: 'Toast protéiné',
    ingredients: ['130g de cottage cheese', '1 œuf', 'La garniture de votre choix'],
    time: '12-15 min à 180°',
  },
  {
    shortcode: 'DVuFDhADE8O',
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
    title: 'Cookies moelleux pommes & cannelle',
    ingredients: ['2 pommes', '2 œufs', "1 c. à soupe d'huile de coco", 'Cannelle', 'Levure chimique', "25g de flocons d'avoine", '25g de farine'],
    time: '14-17 min à 180°',
  },
  {
    shortcode: 'DVl5CPZjEOk',
    title: 'Wrap avocat',
    ingredients: ['1 avocat', '3 œufs', '100g de cottage cheese', 'Garniture de votre choix'],
    time: '12-15 min à 180°',
  },
  {
    shortcode: 'DVhTOyADIl7',
    title: 'Moelleux crème de riz',
    ingredients: ['1 scoop de crème de riz', '1 scoop de whey isolat chocolat', 'Du lait', 'Garniture de votre choix'],
    time: '45 sec – 1 min',
  },
  {
    shortcode: 'DVeSC8KDDqA',
    title: 'Snickers maison',
    ingredients: ['1 banane', 'Beurre de cacahuète', 'Chocolat', 'Pistaches (ou autre oléagineux)'],
    time: 'Sans cuisson',
  },
  {
    shortcode: 'DUraa15CO0B',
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

export function RecipesPage() {
  usePublicPage({
    title: 'Recettes simples pour bien manger quand on s’entraîne | CP Coaching',
    path: '/recettes',
    description: 'Les recettes maison de Charles Pennone, coach sportif à Nice : des idées simples pour bien manger quand on s’entraîne.',
  })
  const [videosEnabled, setVideosEnabled] = useState(false)
  useInstagramEmbed(videosEnabled)

  return (
    <SiteShell>
      <PageHeading title="Mes recettes">
        <p>Des idées simples et faites maison pour bien manger quand on s’entraîne, à refaire chez vous.</p>
      </PageHeading>

      <div className="site-width py-12 sm:py-16">
        {videosEnabled ? null : (
          <div className="mb-10 flex flex-col items-start gap-4 rounded-lg border p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-2xl text-base">
              Chaque recette existe en vidéo. Les vidéos sont hébergées par Instagram, qui peut déposer des cookies.{' '}
              <Link to="/confidentialite" className="underline underline-offset-4">
                En savoir plus
              </Link>
            </p>
            <button type="button" onClick={() => setVideosEnabled(true)} className="bouton-trait shrink-0">
              <Play className="size-5" aria-hidden />
              Afficher les vidéos
            </button>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {RECIPES.map((recipe) => (
            <article key={recipe.shortcode} className="coin flex flex-col bg-card p-6">
              <h2 className="titre pr-4 text-[22px] leading-tight text-balance">{recipe.title}</h2>
              <p className="mt-2 flex items-center gap-2 text-base font-semibold">
                <Clock className="size-4" aria-hidden />
                {recipe.time}
              </p>
              <ul className="mt-4 flex list-disc flex-col gap-1 pl-5 text-base text-muted-foreground marker:text-gold-text">
                {recipe.ingredients.map((ingredient) => (
                  <li key={ingredient}>{ingredient}</li>
                ))}
              </ul>
              {videosEnabled ? (
                <div className="mt-5">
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
                      className="text-base underline underline-offset-4"
                    >
                      Voir la vidéo sur Instagram
                    </a>
                  </blockquote>
                </div>
              ) : null}
            </article>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <a href="https://www.instagram.com/charlesp.coaching/" target="_blank" rel="noreferrer" className="bouton-trait">
            Toutes les recettes sur Instagram
          </a>
          <Link to="/#bilan" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">
            Demander mon bilan offert
          </Link>
        </div>
      </div>
    </SiteShell>
  )
}
