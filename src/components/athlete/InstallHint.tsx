import { useEffect, useState } from 'react'
import { Share, Smartphone, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { currentOwner, getQueuedLogs, OUTBOX_CHANGE } from '@/db/local'
import { useQueuedMessages } from '@/hooks/useQueuedMessages'
import { forgetInstallEvent, INSTALL_HINT_KEY, installEvent, isInstalled, isIos, onInstallEvent, type InstallPrompt } from '@/lib/install'

/** Aide à mettre l'application sur l'écran d'accueil. Proposée une fois, sans insister. */
export function InstallHint() {
  const [hidden, setHidden] = useState(() => isInstalled() || localStorage.getItem(INSTALL_HINT_KEY) !== null)
  const [prompt, setPrompt] = useState<InstallPrompt | null>(installEvent)
  const [steps, setSteps] = useState(false)
  const ios = isIos()

  const waitingMessages = useQueuedMessages().length > 0
  const [waitingLogs, setWaitingLogs] = useState(true)

  useEffect(() => onInstallEvent(setPrompt), [])

  useEffect(() => {
    const refresh = () => void getQueuedLogs(currentOwner()).then((logs) => setWaitingLogs(logs.length > 0), () => undefined)
    refresh()
    window.addEventListener(OUTBOX_CHANGE, refresh)
    return () => window.removeEventListener(OUTBOX_CHANGE, refresh)
  }, [])

  // Sur iPhone, l'application installée ne retrouve pas ce qui attend encore dans le navigateur.
  if (hidden || waitingLogs || waitingMessages || (!prompt && !ios)) return null

  function dismiss() {
    localStorage.setItem(INSTALL_HINT_KEY, '1')
    setHidden(true)
  }

  async function handleInstall() {
    if (!prompt) {
      setSteps(true)
      return
    }
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    forgetInstallEvent()
    setPrompt(null)
    if (outcome === 'accepted') dismiss()
  }

  return (
    <section aria-label="Installer l’application" className="rounded-lg border border-border/70 px-4 py-2 text-sm">
      <div className="flex items-center gap-3">
        <Smartphone className="size-5 shrink-0 text-primary" aria-hidden />
        <p className="flex-1">Gardez l’application sur votre écran d’accueil.</p>
        {steps ? null : (
          <Button variant="outline" className="h-11 shrink-0" onClick={() => void handleInstall()}>
            {prompt ? 'Installer' : 'Comment ?'}
          </Button>
        )}
        <Button variant="ghost" size="icon" className="size-11 shrink-0" aria-label="Ne plus proposer" onClick={dismiss}>
          <X className="size-4" />
        </Button>
      </div>
      {steps ? (
        <ol className="list-decimal py-2 pl-5 text-muted-foreground marker:text-primary">
          <li>
            Touchez le bouton de partage de votre navigateur <Share className="inline size-4" aria-label="carré avec une flèche vers le haut" />.
          </li>
          <li>Choisissez « Sur l’écran d’accueil », puis « Ajouter ».</li>
          <li>Ouvrez l’application depuis sa nouvelle icône et reconnectez-vous une fois.</li>
        </ol>
      ) : null}
    </section>
  )
}
