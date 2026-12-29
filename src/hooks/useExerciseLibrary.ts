import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { fetchLibrary, saveLibrary, type ProgramExerciseRow } from '@/api/coachApi'
import { hasExercise, libraryFromRow, type LibraryExercise } from '@/lib/library'

export interface ExerciseLibrary {
  /** `null` tant que la bibliothèque n'est pas chargée. */
  exercises: LibraryExercise[] | null
  saving: boolean
  /** Recharge la bibliothèque, qui a pu changer dans un autre onglet. Renvoie `false` en cas d'échec. */
  refresh: () => Promise<boolean>
  addFromRow: (row: ProgramExerciseRow) => Promise<void>
}

export function useExerciseLibrary(): ExerciseLibrary {
  const [exercises, setExercises] = useState<LibraryExercise[] | null>(null)
  const [saving, setSaving] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setExercises((await fetchLibrary()).exercises)
      return true
    } catch {
      return false
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  async function addFromRow(row: ProgramExerciseRow) {
    setSaving(true)
    try {
      // L'enregistrement remplace toute la bibliothèque : repartir de la version du serveur.
      const current = await fetchLibrary()
      if (hasExercise(current.exercises, row.exercise)) {
        setExercises(current.exercises)
        toast.info('Cet exercice est déjà dans la bibliothèque.')
        return
      }
      const saved = await saveLibrary({ ...current, exercises: [...current.exercises, libraryFromRow(row)] })
      setExercises(saved.exercises)
      toast.success(`« ${row.exercise.trim()} » ajouté à la bibliothèque.`)
    } catch {
      toast.error("Échec de l'ajout à la bibliothèque.")
    } finally {
      setSaving(false)
    }
  }

  return { exercises, saving, refresh, addFromRow }
}
