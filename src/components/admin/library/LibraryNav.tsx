import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'

const ITEMS = [
  { to: '/admin/library', label: 'Exercices et aliments' },
  { to: '/admin/library/modeles', label: 'Modèles' },
]

export function LibraryNav() {
  return (
    <nav aria-label="Bibliothèque" className="flex gap-2">
      {ITEMS.map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            cn(
              'flex min-h-11 items-center rounded-full border px-4 text-sm font-medium',
              isActive ? 'border-primary/50 bg-primary/10 text-primary' : 'border-border/70 text-muted-foreground hover:text-foreground',
            )
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
