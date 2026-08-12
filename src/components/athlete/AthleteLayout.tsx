import { Link, Outlet } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { useOfflineSync } from '@/hooks/useOfflineSync'
import { OnlineStatusBadge } from './OnlineStatusBadge'

export function AthleteLayout() {
  const { pendingCount } = useOfflineSync()

  return (
    <div className="min-h-screen bg-background pb-16">
      <header className="flex h-14 items-center justify-between border-b px-4">
        <span className="font-semibold">Workout</span>
        <div className="flex items-center gap-2">
          {pendingCount > 0 ? <Badge variant="outline">{pendingCount} en attente</Badge> : null}
          <OnlineStatusBadge />
        </div>
      </header>
      <main className="px-4 py-4">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 flex h-14 items-center justify-around border-t bg-background">
        <Link to="/" className="text-sm">
          Séance
        </Link>
        <Link to="/resume" className="text-sm">
          Résumé
        </Link>
        <Link to="/historique" className="text-sm">
          Historique
        </Link>
      </nav>
    </div>
  )
}
