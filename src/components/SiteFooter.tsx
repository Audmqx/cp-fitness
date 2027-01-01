import { Link } from 'react-router-dom'

const LINKS = [
  { to: '/tarifs', label: 'Tarifs' },
  { to: '/recettes', label: 'Recettes' },
  { to: '/mentions-legales', label: 'Mentions légales' },
  { to: '/confidentialite', label: 'Politique de confidentialité' },
]

export function SiteFooter() {
  return (
    <footer className="nuit bg-background">
      <div className="site-width flex flex-col gap-6 pt-10 pb-24 sm:flex-row sm:items-end sm:justify-between sm:pb-10">
        <div>
          <p className="titre text-xl">CP Coaching</p>
          <p className="mt-1 text-base text-muted-foreground">Charles Pennone, coach sportif à Nice et en ligne</p>
          <a href="mailto:contact@cp-coaching.fr" className="inline-flex min-h-11 items-center text-base underline underline-offset-4">
            contact@cp-coaching.fr
          </a>
        </div>
        <nav aria-label="Pied de page" className="flex flex-wrap gap-x-6 text-base">
          {LINKS.map(({ to, label }) => (
            <Link key={to} to={to} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}

/** Liens légaux seuls, pour les écrans de connexion et d'activation. */
export function LegalLinks() {
  return (
    <nav aria-label="Informations légales" className="flex flex-wrap gap-x-6 text-sm text-muted-foreground">
      {LINKS.slice(2).map(({ to, label }) => (
        <Link key={to} to={to} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
          {label}
        </Link>
      ))}
    </nav>
  )
}
