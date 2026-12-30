import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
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

const EXERCISE_FIELDS: { key: keyof Exercise; label: string }[] = [
  { key: 'name', label: 'Nom' },
  { key: 'muscleGroup', label: 'Groupe musculaire' },
  { key: 'sets', label: 'Séries' },
  { key: 'reps', label: 'Reps' },
  { key: 'rir', label: 'RIR' },
  { key: 'rest', label: 'Repos' },
  { key: 'note', label: 'Note' },
  { key: 'videoUrl', label: 'Vidéo' },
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

  if (loading) return <p className="text-muted-foreground">Chargement...</p>
  if (!library) return <p className="text-muted-foreground">Bibliothèque indisponible.</p>

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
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
          <div className="overflow-x-auto">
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
                      <Button
                        variant="destructive"
                        size="icon-sm"
                        onClick={() => setLibrary({ ...library, exercises: library.exercises.filter((_, i) => i !== index) })}
                      >
                        ✕
                      </Button>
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
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Catégorie</TableHead>
                  <TableHead>Protéines</TableHead>
                  <TableHead>Glucides</TableHead>
                  <TableHead>Lipides</TableHead>
                  <TableHead>Fibres</TableHead>
                  <TableHead>Kcal</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {library.foods.map((food, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <Input className="min-w-32" value={food.name} onChange={(event) => updateFood(index, { name: event.target.value })} />
                    </TableCell>
                    <TableCell>
                      <Input className="min-w-28" value={food.category} onChange={(event) => updateFood(index, { category: event.target.value })} />
                    </TableCell>
                    <TableCell>
                      <Input
                        className="w-20"
                        type="number"
                        value={food.protein}
                        onChange={(event) => updateFood(index, { protein: Number(event.target.value) })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        className="w-20"
                        type="number"
                        value={food.carbs}
                        onChange={(event) => updateFood(index, { carbs: Number(event.target.value) })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        className="w-20"
                        type="number"
                        value={food.fat}
                        onChange={(event) => updateFood(index, { fat: Number(event.target.value) })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        className="w-20"
                        type="number"
                        value={food.fiber}
                        onChange={(event) => updateFood(index, { fiber: Number(event.target.value) })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        className="w-20"
                        type="number"
                        value={food.kcal}
                        onChange={(event) => updateFood(index, { kcal: Number(event.target.value) })}
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="destructive"
                        size="icon-sm"
                        onClick={() => setLibrary({ ...library, foods: library.foods.filter((_, i) => i !== index) })}
                      >
                        ✕
                      </Button>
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
