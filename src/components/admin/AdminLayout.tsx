import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { BrandMark } from '@/components/BrandMark'
import { Button } from '@/components/ui/button'
import { confirmLeave } from '@/hooks/useUnsavedChanges'
import { cn } from '@/lib/utils'
import { useCoachAuth } from '@/stores/useCoachAuth'

const NAV_ITEMS = [
  { to: '/admin', label: 'Clients' },
  { to: '/admin/library', label: 'Bibliothèque' },
  { to: '/admin/compte', label: 'Compte' },
]

export function AdminLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  // Une fiche client (/admin/clients/…) fait partie de « Clients ».
  const current = NAV_ITEMS.find(({ to }) => to !== '/admin' && pathname.startsWith(to))?.to ?? '/admin'
  const logout = useCoachAuth((state) => state.logout)

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <nav className="flex items-center gap-4 text-sm">
            <BrandMark />
            {NAV_ITEMS.map(({ to, label }) => {
              const active = to === current
              return (
                <Link
                  key={to}
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  className={cn('py-3', active ? 'font-semibold' : 'text-muted-foreground hover:text-foreground')}
                >
                  {label}
                </Link>
              )
            })}
          </nav>
          <Button
            variant="ghost"
            size="sm"
            className="h-11 min-w-11"
            onClick={() => {
              if (!confirmLeave()) return
              logout()
              navigate('/admin/login')
            }}
          >
            <LogOut className="size-5 sm:hidden" aria-hidden />
            <span className="sr-only sm:not-sr-only">Déconnexion</span>
          </Button>
        </div>
      </header>
      <main className="container px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
