import { Link } from 'react-router-dom'

export function LegalLinks() {
  return (
    <nav aria-label="Informations légales" className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
      <Link to="/mentions-legales" className="py-1 transition-colors hover:text-primary">
        Mentions légales
      </Link>
      <Link to="/confidentialite" className="py-1 transition-colors hover:text-primary">
        Politique de confidentialité
      </Link>
    </nav>
  )
}

export function SiteFooter() {
  return (
    <footer className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-10">
      <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} Charles Pennone — Coaching sportif</p>
      <LegalLinks />
    </footer>
  )
}
