import { Link, Outlet, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { BrandMark } from '@/components/BrandMark'
import { Button } from '@/components/ui/button'
import { confirmLeave } from '@/hooks/useUnsavedChanges'
import { useCoachAuth } from '@/stores/useCoachAuth'

export function AdminLayout() {
  const navigate = useNavigate()
  const logout = useCoachAuth((state) => state.logout)

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <nav className="flex items-center gap-4 text-sm">
            <BrandMark />
            <Link to="/admin" className="font-semibold">
              Clients
            </Link>
            <Link to="/admin/library" className="text-muted-foreground hover:text-foreground">
              Bibliothèque
            </Link>
            <Link to="/admin/compte" className="text-muted-foreground hover:text-foreground">
              Compte
            </Link>
          </nav>
          <Button
            variant="ghost"
            size="sm"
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
