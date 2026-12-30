import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ClipboardCheck, ClipboardList, History, LogOut, ShieldCheck, Utensils } from 'lucide-react'
import { BarbellIcon } from '@/components/BarbellIcon'
import { BrandMark } from '@/components/BrandMark'
import { Badge } from '@/components/ui/badge'
import { syncNow, useOfflineSync } from '@/hooks/useOfflineSync'
import { useQueuedLogs } from '@/hooks/useQueuedLogs'
import { clearLocalData, currentOwner, getQueuedLogs, getSavedProgress, removeExpiredData } from '@/db/local'
import { cn } from '@/lib/utils'
import { useClientAuth } from '@/stores/useClientAuth'
import { useHealthConsent } from '@/stores/useHealthConsent'

const NAV_ITEMS = [
  { to: '/entrainement', label: 'Séance', Icon: BarbellIcon },
  { to: '/entrainement/suivi', label: 'Mon suivi', Icon: ClipboardList },
  { to: '/entrainement/repas', label: 'Repas', Icon: Utensils },
  { to: '/entrainement/resume', label: 'Résumé', Icon: ClipboardCheck },
  { to: '/entrainement/historique', label: 'Historique', Icon: History },
]

export function AthleteLayout() {
  useOfflineSync()
  const queuedLogs = useQueuedLogs() ?? []
  const refused = queuedLogs.some((log) => log.refused)
  const logout = useClientAuth((state) => state.logout)
  const location = useLocation()
  const consent = useHealthConsent((state) => state.consent)
  const loadConsent = useHealthConsent((state) => state.load)
  const onHealthPage = location.pathname === '/entrainement/sante'

  useEffect(() => {
    loadConsent().catch(() => undefined)
  }, [loadConsent])

  useEffect(() => {
    removeExpiredData().catch(() => undefined)
  }, [])

  async function handleLogout() {
    await syncNow({ retryRefused: true })
    const waiting = (await getQueuedLogs()).length
    let message = 'Se déconnecter de votre espace ?'
    if (waiting > 0) {
      message = 'Des séances n’ont pas encore pu être envoyées à votre coach : elles seront perdues. Se déconnecter quand même ?'
    } else if (await getSavedProgress()) {
      message = 'Votre séance en cours sera effacée. Se déconnecter quand même ?'
    }
    if (!window.confirm(message)) return
    const owner = currentOwner()
    // Sans réseau, le serveur ne répond pas, mais l'appareil est bien déconnecté.
    const loggedOut = logout().catch(() => undefined)
    await clearLocalData(owner)
    await loggedOut
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border/70 bg-background/85 px-4 backdrop-blur-md">
        <span className="flex items-center gap-3 text-xs font-medium tracking-[0.18em] text-foreground uppercase sm:text-sm">
          <BrandMark />
          Charles Pennone
        </span>
        <div className="flex items-center">
          {queuedLogs.length > 0 ? (
            <Link to="/entrainement/historique" className="flex min-h-11 items-center px-1">
              <Badge variant={refused ? 'destructive' : 'outline'}>
                {refused ? 'Envoi refusé' : `${queuedLogs.length} en attente`}
              </Badge>
            </Link>
          ) : null}
          <Link
            to="/entrainement/sante"
            aria-label="Mes données de santé"
            title="Mes données de santé"
            className={cn(
              'flex size-11 items-center justify-center rounded-lg transition-colors hover:text-primary',
              onHealthPage ? 'text-primary' : 'text-muted-foreground',
            )}
          >
            <ShieldCheck className="size-5" />
          </Link>
          <button
            type="button"
            aria-label="Se déconnecter"
            title="Se déconnecter"
            onClick={() => void handleLogout()}
            className="flex size-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-primary"
          >
            <LogOut className="size-5" />
          </button>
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
