import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ExercisesCard } from '@/components/admin/library/ExercisesCard'
import { FoodsCard } from '@/components/admin/library/FoodsCard'
import { Button } from '@/components/ui/button'
import { fetchLibrary, saveLibrary, type LibraryData } from '@/api/coachApi'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'

export function LibraryPage() {
  const [library, setLibrary] = useState<LibraryData | null>(null)
  const [savedLibrary, setSavedLibrary] = useState<LibraryData | null>(null)
  const [loading, setLoading] = useState(true)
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
        toast.error('Impossible de charger la bibliothèque.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  async function handleSave() {
    if (!library) return
    setSaving(true)
    try {
      const saved = await saveLibrary(library)
      setSavedLibrary(saved)
      // Garder ce qui a été tapé pendant l'enregistrement.
      setLibrary((current) => (current === library ? saved : current))
      toast.success('Bibliothèque enregistrée.')
    } catch {
      toast.error("Échec de l'enregistrement de la bibliothèque.")
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p className="text-muted-foreground">Chargement...</p>
  if (!library) return <p className="text-muted-foreground">Bibliothèque indisponible.</p>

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

      <ExercisesCard exercises={library.exercises} onChange={(exercises) => setLibrary((current) => current && { ...current, exercises })} />

      <FoodsCard foods={library.foods} onChange={(foods) => setLibrary((current) => current && { ...current, foods })} />
    </div>
  )
}
