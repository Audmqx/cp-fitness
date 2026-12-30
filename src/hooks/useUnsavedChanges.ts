import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'

const MESSAGE = 'Des modifications ne sont pas enregistrées. Quitter quand même ? Elles seront perdues.'

let unsaved = false

/** À appeler avant un départ voulu (suppression, déconnexion) pour ne pas redemander confirmation. */
export function discardUnsavedChanges() {
  unsaved = false
}

export function hasUnsavedChanges(): boolean {
  return unsaved
}

/** Demande confirmation s'il reste des modifications. Renvoie `true` si on peut quitter. */
export function confirmLeave(): boolean {
  if (unsaved && !window.confirm(MESSAGE)) return false
  discardUnsavedChanges()
  return true
}

/** Avertit avant de changer de page, de recharger ou de fermer l'onglet tant que `dirty` est vrai. */
export function useUnsavedChanges(dirty: boolean) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => unsaved && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    unsaved = dirty
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => {
      unsaved = false
      window.removeEventListener('beforeunload', warn)
    }
  }, [dirty])

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(MESSAGE)) {
      blocker.proceed()
    } else {
      blocker.reset()
    }
  }, [blocker])
}
