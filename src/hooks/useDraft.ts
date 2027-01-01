import { useCallback, useState } from 'react'
import { currentOwner } from '@/db/local'
import { DRAFTS_KEY } from '@/api/http'

interface Stored {
  owner: string
  drafts: Record<string, unknown>
}

function read(): Stored {
  const empty = { owner: currentOwner(), drafts: {} }
  try {
    const stored = JSON.parse(sessionStorage.getItem(DRAFTS_KEY) ?? 'null') as Stored | null
    return stored?.owner === empty.owner ? stored : empty
  } catch {
    return empty
  }
}

/**
 * Message en cours d'écriture : gardé si le client change d'onglet, ferme la fenêtre ou recharge la page. Seulement dans
 * l'onglet du navigateur, et effacé comme le reste à la déconnexion et sans accord santé.
 */
export function useDraft<T>(key: string, initial: T): [T, (value: T) => void, () => void] {
  const [value, setValue] = useState<T>(() => (read().drafts[key] as T | undefined) ?? initial)

  const save = useCallback(
    (next: T | undefined) => {
      const { owner, drafts } = read()
      const { [key]: _, ...others } = drafts
      sessionStorage.setItem(DRAFTS_KEY, JSON.stringify({ owner, drafts: next === undefined ? others : { ...others, [key]: next } }))
    },
    [key],
  )

  return [
    value,
    (next) => {
      setValue(next)
      save(next)
    },
    () => {
      setValue(initial)
      save(undefined)
    },
  ]
}
