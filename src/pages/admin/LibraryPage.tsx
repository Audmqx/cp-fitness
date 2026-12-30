import { useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import { FieldCard, type CardField } from '@/components/admin/FieldCard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { fetchLibrary, saveLibrary, type LibraryData } from '@/api/coachApi'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'

type Exercise = LibraryData['exercises'][number]
type Food = LibraryData['foods'][number]

const emptyExercise: Exercise = { name: '', muscleGroup: '', sets: '', reps: '', rir: '', rest: '', note: '', videoUrl: '' }
const emptyFood: Food = { name: '', category: '', protein: 0, carbs: 0, fat: 0, fiber: 0, kcal: 0 }

const EXERCISE_FIELDS: CardField<keyof Exercise>[] = [
  { key: 'name', label: 'Nom', span: 'col-span-6' },
  { key: 'muscleGroup', label: 'Groupe musculaire', span: 'col-span-6' },
  { key: 'sets', label: 'Séries', span: 'col-span-3' },
  { key: 'reps', label: 'Reps', span: 'col-span-3' },
  { key: 'rir', label: 'RIR', span: 'col-span-3' },
  { key: 'rest', label: 'Repos', span: 'col-span-3' },
  { key: 'note', label: 'Note', span: 'col-span-6' },
  { key: 'videoUrl', label: 'Vidéo', span: 'col-span-6' },
]

const FOOD_FIELDS: CardField<keyof Food>[] = [
  { key: 'name', label: 'Nom', span: 'col-span-6' },
  { key: 'category', label: 'Catégorie', span: 'col-span-6' },
  { key: 'protein', label: 'Protéines', span: 'col-span-2', type: 'number' },
  { key: 'carbs', label: 'Glucides', span: 'col-span-2', type: 'number' },
  { key: 'fat', label: 'Lipides', span: 'col-span-2', type: 'number' },
  { key: 'fiber', label: 'Fibres', span: 'col-span-3', type: 'number' },
  { key: 'kcal', label: 'Kcal', span: 'col-span-3', type: 'number' },
]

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

  function updateExercise(index: number, patch: Partial<Exercise>) {
    if (!library) return
    setLibrary({ ...library, exercises: library.exercises.map((ex, i) => (i === index ? { ...ex, ...patch } : ex)) })
  }

  function updateFood(index: number, patch: Partial<Food>) {
    if (!library) return
    setLibrary({ ...library, foods: library.foods.map((food, i) => (i === index ? { ...food, ...patch } : food)) })
  }

  function changeFood(index: number, key: keyof Food, value: string) {
    updateFood(index, { [key]: key === 'name' || key === 'category' ? value : Number(value) })
  }

  function removeExercise(index: number) {
    if (!library) return
    setLibrary({ ...library, exercises: library.exercises.filter((_, i) => i !== index) })
  }

  function removeFood(index: number) {
    if (!library) return
    setLibrary({ ...library, foods: library.foods.filter((_, i) => i !== index) })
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

      <Card>
        <CardHeader>
          <CardTitle>Exercices</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-3 lg:hidden">
            {library.exercises.map((exercise, index) => (
              <FieldCard
                key={index}
                title={`Exercice ${index + 1}`}
                actions={<RemoveButton label="Supprimer l'exercice" onClick={() => removeExercise(index)} />}
                fields={EXERCISE_FIELDS}
                values={exercise}
                onChange={(key, value) => updateExercise(index, { [key]: value })}
              />
            ))}
          </ul>
          <div className="hidden overflow-x-auto lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  {EXERCISE_FIELDS.map((field) => (
                    <TableHead key={field.key}>{field.label}</TableHead>
                  ))}
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {library.exercises.map((exercise, index) => (
                  <TableRow key={index}>
                    {EXERCISE_FIELDS.map((field) => (
                      <TableCell key={field.key}>
                        <Input
                          className="min-w-24"
                          value={exercise[field.key]}
                          onChange={(event) => updateExercise(index, { [field.key]: event.target.value })}
                        />
                      </TableCell>
                    ))}
                    <TableCell>
                      <RemoveButton label="Supprimer l'exercice" onClick={() => removeExercise(index)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => setLibrary({ ...library, exercises: [...library.exercises, { ...emptyExercise }] })}
          >
            + Exercice
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Aliments</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-3 lg:hidden">
            {library.foods.map((food, index) => (
              <FieldCard
                key={index}
                title={`Aliment ${index + 1}`}
                actions={<RemoveButton label="Supprimer l'aliment" onClick={() => removeFood(index)} />}
                fields={FOOD_FIELDS}
                values={food}
                onChange={(key, value) => changeFood(index, key, value)}
              />
            ))}
          </ul>
          <div className="hidden overflow-x-auto lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  {FOOD_FIELDS.map((field) => (
                    <TableHead key={field.key}>{field.label}</TableHead>
                  ))}
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {library.foods.map((food, index) => (
                  <TableRow key={index}>
                    {FOOD_FIELDS.map((field) => (
                      <TableCell key={field.key}>
                        <Input
                          className={field.type === 'number' ? 'w-20' : 'min-w-28'}
                          type={field.type}
                          value={food[field.key]}
                          onChange={(event) => changeFood(index, field.key, event.target.value)}
                        />
                      </TableCell>
                    ))}
                    <TableCell>
                      <RemoveButton label="Supprimer l'aliment" onClick={() => removeFood(index)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => setLibrary({ ...library, foods: [...library.foods, { ...emptyFood }] })}
          >
            + Aliment
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button variant="destructive" size="icon-sm" aria-label={label} onClick={onClick}>
      <X />
    </Button>
  )
}
