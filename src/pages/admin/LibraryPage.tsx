import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ExercisesCard } from '@/components/admin/library/ExercisesCard'
import { FoodsCard } from '@/components/admin/library/FoodsCard'
import { LibraryNav } from '@/components/admin/library/LibraryNav'
import { SaveConflictDialog } from '@/components/admin/SaveConflictDialog'
import { LoadError } from '@/components/LoadError'
import { Button } from '@/components/ui/button'
import { fetchLibrary, savedElsewhere, saveLibrary, type LibraryData } from '@/api/coachApi'
import { useSaveConflict } from '@/hooks/useSaveConflict'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import { mergeChanges } from '@/lib/merge-changes'

export function LibraryPage() {
  const [library, setLibrary] = useState<LibraryData | null>(null)
  const [savedLibrary, setSavedLibrary] = useState<LibraryData | null>(null)
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const { conflict, resolve, cancel } = useSaveConflict<LibraryData>()
  const [saving, setSaving] = useState(false)

  const dirty = useMemo(() => JSON.stringify(library) !== JSON.stringify(savedLibrary), [library, savedLibrary])
  useUnsavedChanges(dirty)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const data = await fetchLibrary()
        if (!cancelled) {
          setLibrary(data)
          setSavedLibrary(data)
        }
      } catch {
        // La page propose de réessayer.
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [attempt])

  async function handleSave() {
    if (!library || !savedLibrary) return
    setSaving(true)
    try {
      const saved = await saveLibrary(library)
      setSavedLibrary(saved)
      // Garder ce qui a été tapé pendant l'enregistrement.
      setLibrary((current) => (current === library ? saved : current))
      toast.success('Bibliothèque enregistrée.')
    } catch (error) {
      const other = savedElsewhere<LibraryData>(error)
      if (!other) {
        toast.error('La bibliothèque n’a pas été enregistrée. Votre saisie est toujours là, réessayez.')
        return
      }
      resolve({
        // La version enregistrée n'est pas une saisie : elle ne compte pas comme une différence.
        base: { ...savedLibrary, revision: other.revision },
        mine: { ...library, revision: other.revision },
        theirs: other,
        labels: { exercises: 'Exercices', foods: 'Aliments' },
        rebase: (next, latest) => {
          // Garder ce qui a été tapé pendant l'enregistrement.
          setLibrary((current) => (current ? mergeChanges(library, current, next).merged : next))
          setSavedLibrary(latest)
        },
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p className="text-muted-foreground">Chargement...</p>
  if (!library) return <LoadError message="La bibliothèque n’a pas pu se charger." onRetry={() => setAttempt((current) => current + 1)} />

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <h1 className="text-xl font-semibold">Bibliothèque</h1>
        <div className="flex items-center gap-3">
          {dirty ? (
            <span role="status" className="text-xs text-primary">
              Non enregistré
            </span>
          ) : null}
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </div>
      </div>

      <LibraryNav />

      {conflict ? <SaveConflictDialog parts={conflict.parts} onKeepMine={conflict.keepMine} onTakeOther={conflict.takeOther} onClose={cancel} /> : null}

      <ExercisesCard exercises={library.exercises} onChange={(exercises) => setLibrary((current) => current && { ...current, exercises })} />

      <FoodsCard foods={library.foods} onChange={(foods) => setLibrary((current) => current && { ...current, foods })} />
    </div>
  )
}
