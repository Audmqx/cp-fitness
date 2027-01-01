/** Question d'installation de Chrome et Edge, absente des types du navigateur. */
export interface InstallPrompt extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/** Aide déjà fermée sur cet appareil. */
export const INSTALL_HINT_KEY = 'cp-installation'

let waiting: InstallPrompt | null = null
const listeners = new Set<(event: InstallPrompt) => void>()

/** À appeler au démarrage : l'événement peut arriver avant l'affichage de la page. */
export function watchInstallPrompt(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    waiting = event as InstallPrompt
    listeners.forEach((listener) => listener(waiting as InstallPrompt))
  })
}

export const installEvent = () => waiting

/** Le navigateur ne laisse poser la question qu'une fois par événement. */
export function forgetInstallEvent(): void {
  waiting = null
}

export function onInstallEvent(listener: (event: InstallPrompt) => void): () => void {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export function isInstalled(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
}

/** iPhone et iPad, y compris un iPad récent qui se présente comme un Mac. */
export function isIos(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
}
