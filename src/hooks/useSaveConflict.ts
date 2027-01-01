import { useState } from 'react'
import { toast } from 'sonner'
import { mergeChanges } from '@/lib/merge-changes'

interface Conflict {
  parts: string[]
  keepMine: () => void
  takeOther: () => void
}

interface Versions<T extends object> {
  base: T
  mine: T
  theirs: T
  labels: Partial<Record<keyof T, string>>
  /** Repart de la version de l'autre écran avec la saisie réunie ; le coach vérifie, puis enregistre. */
  rebase: (next: T, latest: T) => void
}

/** Enregistrement refusé parce qu'un autre écran a enregistré entre-temps. Rien n'est écrasé sans choix du coach. */
export function useSaveConflict<T extends object>() {
  const [conflict, setConflict] = useState<Conflict | null>(null)

  function resolve({ base, mine, theirs, labels, rebase }: Versions<T>) {
    const { merged, conflicts, taken } = mergeChanges(base, mine, theirs)
    const names = (keys: (keyof T)[]) => [...new Set(keys.map((key) => labels[key] ?? 'Autres informations'))]
    const finish = (next: T) => {
      setConflict(null)
      rebase(next, theirs)
      toast.info('Vos deux écrans sont réunis. Vérifiez avant d’enregistrer ou de publier.', {
        description: taken.length > 0 ? `Repris de l’autre écran : ${names(taken).join(', ')}.` : undefined,
        descriptionClassName: '!text-foreground/80',
        duration: 10_000,
      })
    }
    if (conflicts.length === 0) {
      finish(merged)
      return
    }
    const others = Object.fromEntries(conflicts.map((key) => [key, theirs[key]])) as Partial<T>
    setConflict({ parts: names(conflicts), keepMine: () => finish(merged), takeOther: () => finish({ ...merged, ...others }) })
  }

  return { conflict, resolve, cancel: () => setConflict(null) }
}
