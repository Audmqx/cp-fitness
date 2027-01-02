import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ClipboardList, LogOut, MessagesSquare, ShieldCheck } from 'lucide-react'
import { BarbellIcon } from '@/components/BarbellIcon'
import { BrandMark } from '@/components/BrandMark'
import { HealthCheckPrompt } from '@/components/athlete/HealthCheckPrompt'
import { Badge } from '@/components/ui/badge'
import { syncNow, useOfflineSync } from '@/hooks/useOfflineSync'
import { useQueuedLogs } from '@/hooks/useQueuedLogs'
import { useQueuedMessages } from '@/hooks/useQueuedMessages'
import { clearLocalData, currentOwner, getQueuedLogs, getSavedProgress, removeExpiredData } from '@/db/local'
import { clearQueuedMessages, getQueuedMessages, removeExpiredMessages } from '@/db/messages'
import { cn } from '@/lib/utils'
import { useClientAuth } from '@/stores/useClientAuth'
import { useHealthConsent } from '@/stores/useHealthConsent'
import { unreadReplies, useMessages } from '@/stores/useMessages'

const NAV_ITEMS = [
  { to: '/entrainement', label: 'Aujourd’hui', Icon: BarbellIcon },
  { to: '/entrainement/suivi', label: 'Mon parcours', Icon: ClipboardList },
  { to: '/entrainement/coach', label: 'Mon coach', Icon: MessagesSquare },
]

export function AthleteLayout() {
  useOfflineSync()
  const queuedLogs = useQueuedLogs() ?? []
  const queuedMessages = useQueuedMessages()
  const waitingCount = queuedLogs.length + queuedMessages.length
  const refused = [...queuedLogs, ...queuedMessages].some((item) => item.refused)
  const logout = useClientAuth((state) => state.logout)
  const location = useLocation()
  const consent = useHealthConsent((state) => state.consent)
  const loadConsent = useHealthConsent((state) => state.load)
  const onHealthPage = location.pathname === '/entrainement/sante'

  useEffect(() => {
    loadConsent().catch(() => undefined)
  }, [loadConsent])

  const loadMessages = useMessages((state) => state.load)
  const replies = useMessages((state) => unreadReplies(state.thread))

  useEffect(() => {
    void loadMessages()
  }, [loadMessages])

  useEffect(() => {
    removeExpiredData().catch(() => undefined)
    removeExpiredMessages().catch(() => undefined)
  }, [])

  async function handleLogout() {
    await syncNow({ retryRefused: true })
    const waiting = (await getQueuedLogs()).length + (await getQueuedMessages()).length
    let message = 'Se déconnecter de votre espace ?'
    if (waiting > 0) {
      message = 'Des séances ou des messages n’ont pas encore pu être envoyés à votre coach : ils seront perdus. Se déconnecter quand même ?'
    } else if (await getSavedProgress()) {
      message = 'Votre séance en cours sera effacée. Se déconnecter quand même ?'
    }
    if (!window.confirm(message)) return
    const owner = currentOwner()
    // Sans réseau, le serveur ne répond pas, mais l'appareil est bien déconnecté.
    const loggedOut = logout().catch(() => undefined)
    await Promise.all([clearLocalData(owner), clearQueuedMessages(owner)])
    await loggedOut
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border/70 bg-background/85 px-4 backdrop-blur-md">
        <span className="titre flex items-center gap-2.5 text-lg whitespace-nowrap">
          <BrandMark />
          CP Coaching
        </span>
        <div className="flex items-center">
          {waitingCount > 0 ? (
            <Link to={queuedLogs.length > 0 ? '/entrainement/suivi?vue=historique' : '/entrainement/coach'} className="flex min-h-11 items-center px-1">
              <Badge variant={refused ? 'destructive' : 'outline'}>
                {refused ? 'Envoi refusé' : `${waitingCount} en attente`}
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
            className="mb-4 block rounded-lg border border-primary/40 bg-accent px-4 py-3 text-sm"
          >
            Votre coach attend votre réponse sur vos données de santé.{' '}
            <span className="font-medium text-primary underline underline-offset-4">Répondre</span>
          </Link>
        ) : null}
        {location.pathname === '/entrainement' ? <HealthCheckPrompt check={consent?.check} /> : null}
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
            // Le résumé d'une séance et les photos font partie du parcours.
            const path = ['/entrainement/resume', '/entrainement/photos'].includes(location.pathname) ? '/entrainement/suivi' : location.pathname
            const active = to === '/entrainement' ? path === to : path.startsWith(to)
            return (
              <NavLink
                key={to}
                to={to}
                className="relative flex flex-1 flex-col items-center justify-center gap-1"
              >
                {active ? (
                  <motion.span
                    layoutId="athlete-nav-active"
                    className="absolute inset-x-3 inset-y-1.5 rounded-xl bg-accent"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                ) : null}
                <span className="relative">
                  <Icon className={cn('size-5 transition-colors', active ? 'text-primary' : 'text-muted-foreground')} />
                  {to === '/entrainement/coach' && replies > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                      {replies}
                      <span className="sr-only"> nouvelle réponse</span>
                    </span>
                  ) : null}
                </span>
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
