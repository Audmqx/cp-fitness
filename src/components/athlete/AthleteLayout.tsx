import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ClipboardCheck, Dumbbell, History, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useOfflineSync } from '@/hooks/useOfflineSync'
import { cn } from '@/lib/utils'
import { useHealthConsent } from '@/stores/useHealthConsent'

const NAV_ITEMS = [
  { to: '/entrainement', label: 'Séance', Icon: Dumbbell },
  { to: '/entrainement/resume', label: 'Résumé', Icon: ClipboardCheck },
  { to: '/entrainement/historique', label: 'Historique', Icon: History },
]

export function AthleteLayout() {
  const { pendingCount } = useOfflineSync()
  const location = useLocation()
  const consent = useHealthConsent((state) => state.consent)
  const loadConsent = useHealthConsent((state) => state.load)
  const onHealthPage = location.pathname === '/entrainement/sante'

  useEffect(() => {
    loadConsent().catch(() => undefined)
  }, [loadConsent])

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border/70 bg-background/85 px-4 backdrop-blur-md">
        <span className="text-sm font-medium tracking-[0.2em] text-foreground uppercase">Charles Pennone</span>
        <div className="flex items-center gap-2">
          {pendingCount > 0 ? <Badge variant="outline">{pendingCount} en attente</Badge> : null}
          <Link
            to="/entrainement/sante"
            aria-label="Mes données de santé"
            title="Mes données de santé"
            className={cn(
              'flex size-10 items-center justify-center rounded-lg transition-colors hover:text-primary',
              onHealthPage ? 'text-primary' : 'text-muted-foreground',
            )}
          >
            <ShieldCheck className="size-5" />
          </Link>
        </div>
      </header>

      <main className="px-4 py-4">
        {consent?.status === 'pending' && !onHealthPage ? (
          <Link
            to="/entrainement/sante"
            className="mb-4 block rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm"
          >
            Votre coach attend votre réponse sur vos données de santé.{' '}
            <span className="font-medium text-primary underline underline-offset-4">Répondre</span>
          </Link>
        ) : null}
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.14, ease: 'easeOut' }}
        >
          <Outlet />
        </motion.div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-md items-stretch justify-around px-2">
          {NAV_ITEMS.map(({ to, label, Icon }) => {
            const active = to === '/entrainement' ? location.pathname === '/entrainement' : location.pathname.startsWith(to)
            return (
              <NavLink
                key={to}
                to={to}
                className="relative flex flex-1 flex-col items-center justify-center gap-1"
              >
                {active ? (
                  <motion.span
                    layoutId="athlete-nav-active"
                    className="absolute inset-x-3 inset-y-1.5 rounded-xl bg-primary/10"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                ) : null}
                <Icon className={cn('relative size-5 transition-colors', active ? 'text-primary' : 'text-muted-foreground')} />
                <span className={cn('relative text-[11px] font-medium transition-colors', active ? 'text-primary' : 'text-muted-foreground')}>
                  {label}
                </span>
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
