import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { AuthCard } from '@/components/AuthCard'
import { Button } from '@/components/ui/button'

function homeFor(pathname: string) {
  if (pathname.startsWith('/admin')) return { href: '/admin', label: 'Retour à mes clients' }
  if (pathname.startsWith('/entrainement')) return { href: '/entrainement', label: 'Retour à mon espace' }
  return { href: '/', label: 'Retour à l’accueil' }
}

/** Adresse qui n'existe pas. Le serveur répond « trouvé » pour toutes les pages : on demande donc à Google de l'ignorer. */
export function NotFoundPage() {
  const home = homeFor(useLocation().pathname)

  useEffect(() => {
    const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
    const previousRobots = robots?.content
    const previousTitle = document.title
    document.title = 'Page introuvable | Charles Pennone'
    if (robots) robots.content = 'noindex'
    return () => {
      document.title = previousTitle
      if (robots && previousRobots) robots.content = previousRobots
    }
  }, [])

  return (
    <AuthCard title="Page introuvable">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Cette page n’existe pas ou a changé d’adresse.
      </p>
      <Button asChild className="mt-5 h-11 w-full">
        <a href={home.href}>{home.label}</a>
      </Button>
    </AuthCard>
  )
}

/** Remplace la page blanche quand l'affichage plante. Liens classiques : ils rechargent le site en entier. */
export function CrashPage() {
  const home = homeFor(useLocation().pathname)

  return (
    <AuthCard title="Un problème est survenu">
      <p className="text-sm leading-relaxed text-muted-foreground">
        La page n’a pas pu s’afficher. Rechargez-la : cela suffit le plus souvent.
        Ce qui n’était pas enregistré sera peut-être à ressaisir.
      </p>
      <Button className="mt-5 h-11 w-full" onClick={() => window.location.reload()}>
        Recharger la page
      </Button>
      <Button asChild variant="outline" className="mt-3 h-11 w-full">
        <a href={home.href}>{home.label}</a>
      </Button>
    </AuthCard>
  )
}
