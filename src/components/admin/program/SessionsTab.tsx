import { useState } from 'react'
import { BookmarkPlus, Copy, Library } from 'lucide-react'
import { toast } from 'sonner'
import { CopySessionsDialog, type CopyRequest } from '@/components/admin/program/CopySessionsDialog'
import { ExerciseLibraryPicker } from '@/components/admin/program/ExerciseLibraryPicker'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { ProgramBlock, ProgramData, ProgramExerciseRow, ProgramSession } from '@/api/coachApi'
import { useExerciseLibrary, type ExerciseLibrary } from '@/hooks/useExerciseLibrary'
import { addRows, hasExercise, rowFromLibrary } from '@/lib/library'
import { appendSessions, nextSessionId } from '@/lib/sessions'
import { cn } from '@/lib/utils'

interface SessionsTabProps {
  clientId: number
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

const emptyRow: ProgramExerciseRow = {
  exercise: '',
  sets: '',
  reps: '',
  rir: '',
  rest: '',
  load: '',
  note: '',
  videoUrl: '',
}

export function SessionsTab({ clientId, program, onChange }: SessionsTabProps) {
  const sessions = program.sessions
  const library = useExerciseLibrary()
  const [activeIndex, setActiveIndex] = useState(0)
  const [copyOpen, setCopyOpen] = useState(false)
  const clampedIndex = Math.min(activeIndex, Math.max(sessions.length - 1, 0))
  const active = sessions[clampedIndex]

  function updateSessions(next: ProgramSession[]) {
    onChange({ sessions: next })
  }

  function addSession() {
    const id = nextSessionId(sessions)
    updateSessions([...sessions, { id, label: `Séance ${id}`, subtitle: '', blocks: [] }])
    setActiveIndex(sessions.length)
  }

  function duplicateSession(session: ProgramSession) {
    updateSessions(appendSessions(sessions, [session], { keepPersonal: true }))
    setActiveIndex(sessions.length)
  }

  function copyFromClient({ sessions: added, keepPersonal, planFrom }: CopyRequest) {
    onChange({
      sessions: appendSessions(sessions, added, { keepPersonal }),
      ...(planFrom ? { phases: planFrom.phases, weeklySchedule: planFrom.weeklySchedule } : {}),
    })
    if (added.length > 0) setActiveIndex(sessions.length)
    setCopyOpen(false)
    toast.info('Copie ajoutée. Vérifiez-la, puis cliquez sur Enregistrer.')
  }

  const copyDialog = copyOpen ? (
    <CopySessionsDialog clientId={clientId} onClose={() => setCopyOpen(false)} onCopy={copyFromClient} />
  ) : null

  function removeSession(index: number) {
    updateSessions(sessions.filter((_, i) => i !== index))
    setActiveIndex(0)
  }

  function moveSession(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= sessions.length) return
    const next = [...sessions]
    ;[next[index], next[target]] = [next[target], next[index]]
    updateSessions(next)
    setActiveIndex(target)
  }

  function updateSession(index: number, patch: Partial<ProgramSession>) {
    updateSessions(sessions.map((session, i) => (i === index ? { ...session, ...patch } : session)))
  }

  if (sessions.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">Aucune séance pour l'instant.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={addSession}>
            + Ajouter une séance
          </Button>
          <Button variant="outline" onClick={() => setCopyOpen(true)}>
            <Copy />
            Copier depuis un autre client
          </Button>
        </div>
        {copyDialog}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {sessions.map((session, index) => (
          <Button
            key={session.id}
            type="button"
            variant={index === clampedIndex ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveIndex(index)}
          >
            {session.label || session.id}
          </Button>
        ))}
        <Button variant="outline" size="sm" onClick={addSession}>
          + Séance
        </Button>
        <Button variant="outline" size="sm" onClick={() => setCopyOpen(true)}>
          <Copy />
          Copier depuis un autre client
        </Button>
      </div>
      {copyDialog}

      {active && (
        <div className="flex flex-col gap-4 rounded-lg border p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex basis-full flex-col gap-1.5 sm:basis-auto">
              <Label>Nom</Label>
              <Input value={active.label} onChange={(event) => updateSession(clampedIndex, { label: event.target.value })} />
            </div>
            <div className="flex flex-1 basis-full flex-col gap-1.5 sm:basis-0">
              <Label>Sous-titre</Label>
              <Input
                value={active.subtitle}
                onChange={(event) => updateSession(clampedIndex, { subtitle: event.target.value })}
              />
            </div>
            <Button variant="outline" size="icon-sm" onClick={() => moveSession(clampedIndex, -1)} disabled={clampedIndex === 0}>
              ↑
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => moveSession(clampedIndex, 1)}
              disabled={clampedIndex === sessions.length - 1}
            >
              ↓
            </Button>
            <Button variant="outline" size="sm" onClick={() => duplicateSession(active)}>
              Dupliquer
            </Button>
            <Button variant="destructive" size="sm" onClick={() => removeSession(clampedIndex)}>
              Supprimer la séance
            </Button>
          </div>

          <BlocksEditor
            blocks={active.blocks}
            library={library}
            onChange={(blocks) => updateSession(clampedIndex, { blocks })}
          />
        </div>
      )}
    </div>
  )
}

interface BlocksEditorProps {
  blocks: ProgramBlock[]
  library: ExerciseLibrary
  onChange: (blocks: ProgramBlock[]) => void
}

function BlocksEditor({ blocks, library, onChange }: BlocksEditorProps) {
  function update(index: number, patch: Partial<ProgramBlock>) {
    onChange(blocks.map((block, i) => (i === index ? { ...block, ...patch } : block)))
  }

  function remove(index: number) {
    onChange(blocks.filter((_, i) => i !== index))
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= blocks.length) return
    const next = [...blocks]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-4">
      {blocks.map((block, index) => (
        <div key={index} className="rounded-lg border p-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-1 basis-full flex-col gap-1.5 sm:basis-0">
              <Label>Titre du bloc</Label>
              <Input value={block.title} onChange={(event) => update(index, { title: event.target.value })} />
            </div>
            <Button variant="outline" size="icon-sm" onClick={() => move(index, -1)} disabled={index === 0}>
              ↑
            </Button>
            <Button variant="outline" size="icon-sm" onClick={() => move(index, 1)} disabled={index === blocks.length - 1}>
              ↓
            </Button>
            <Button variant="destructive" size="sm" onClick={() => remove(index)}>
              Supprimer le bloc
            </Button>
          </div>

          {block.isText ? (
            <TextLinesEditor lines={block.lines ?? []} onChange={(lines) => update(index, { lines })} />
          ) : (
            <ExerciseRowsEditor rows={block.rows ?? []} library={library} onChange={(rows) => update(index, { rows })} />
          )}
        </div>
      ))}

      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => onChange([...blocks, { title: 'Nouveau bloc', isText: false, rows: [{ ...emptyRow }] }])}>
          + Bloc exercices
        </Button>
        <Button variant="outline" size="sm" onClick={() => onChange([...blocks, { title: 'Notes', isText: true, lines: [''] }])}>
          + Bloc texte
        </Button>
      </div>
    </div>
  )
}

function TextLinesEditor({ lines, onChange }: { lines: string[]; onChange: (lines: string[]) => void }) {
  function update(index: number, value: string) {
    onChange(lines.map((line, i) => (i === index ? value : line)))
  }

  function remove(index: number) {
    onChange(lines.filter((_, i) => i !== index))
  }

  return (
    <div className="mt-3 flex flex-col gap-2">
      {lines.map((line, index) => (
        <div key={index} className="flex items-center gap-2">
          <Input value={line} onChange={(event) => update(index, event.target.value)} />
          <Button variant="destructive" size="icon-sm" onClick={() => remove(index)}>
            ✕
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange([...lines, ''])} className="self-start">
        + Ligne
      </Button>
    </div>
  )
}

/** `span` : largeur de la case dans la fiche affichée sur téléphone et tablette (grille de 6 colonnes). */
const ROW_FIELDS: { key: keyof ProgramExerciseRow; label: string; span: string }[] = [
  { key: 'exercise', label: 'Exercice', span: 'col-span-6' },
  { key: 'sets', label: 'Séries', span: 'col-span-2' },
  { key: 'reps', label: 'Reps', span: 'col-span-2' },
  { key: 'rir', label: 'RIR', span: 'col-span-2' },
  { key: 'rest', label: 'Repos', span: 'col-span-3' },
  { key: 'load', label: 'Charge', span: 'col-span-3' },
  { key: 'note', label: 'Note', span: 'col-span-6' },
  { key: 'videoUrl', label: 'Vidéo', span: 'col-span-6' },
]

interface ExerciseRowsEditorProps {
  rows: ProgramExerciseRow[]
  library: ExerciseLibrary
  onChange: (rows: ProgramExerciseRow[]) => void
}

function ExerciseRowsEditor({ rows, library, onChange }: ExerciseRowsEditorProps) {
  const [pickerOpen, setPickerOpen] = useState(false)

  async function openPicker() {
    if ((await library.refresh()) || library.exercises) {
      setPickerOpen(true)
    } else {
      toast.error('Impossible de charger la bibliothèque.')
    }
  }

  function update(index: number, patch: Partial<ProgramExerciseRow>) {
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  function remove(index: number) {
    onChange(rows.filter((_, i) => i !== index))
  }

  function rowActions(row: ProgramExerciseRow, index: number) {
    return (
      <div className="flex gap-1">
        <Button
          variant="destructive"
          size="icon-sm"
          aria-label="Supprimer l'exercice"
          onClick={() => remove(index)}
        >
          ✕
        </Button>
        {library.exercises && row.exercise.trim() && !hasExercise(library.exercises, row.exercise) ? (
          <Button
            variant="outline"
            size="icon-sm"
            disabled={library.saving}
            aria-label="Ajouter à la bibliothèque"
            title="Ajouter à la bibliothèque"
            onClick={() => void library.addFromRow(row)}
          >
            <BookmarkPlus />
          </Button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="mt-3">
      <ul className="flex flex-col gap-3 lg:hidden">
        {rows.map((row, index) => (
          <li key={index} className="rounded-lg border bg-muted/30 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-primary">Exercice {index + 1}</span>
              {rowActions(row, index)}
            </div>
            <div className="grid grid-cols-6 gap-3">
              {ROW_FIELDS.map((field) => (
                <label key={field.key} className={cn('flex min-w-0 flex-col gap-1 text-xs text-muted-foreground', field.span)}>
                  {field.label}
                  <Input
                    className="text-foreground"
                    value={row[field.key]}
                    onChange={(event) => update(index, { [field.key]: event.target.value })}
                  />
                </label>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto lg:block">
        <Table>
          <TableHeader>
            <TableRow>
              {ROW_FIELDS.map((field) => (
                <TableHead key={field.key}>{field.label}</TableHead>
              ))}
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={index}>
                {ROW_FIELDS.map((field) => (
                  <TableCell key={field.key}>
                    <Input
                      className="min-w-24"
                      value={row[field.key]}
                      onChange={(event) => update(index, { [field.key]: event.target.value })}
                    />
                  </TableCell>
                ))}
                <TableCell>
                  {rowActions(row, index)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => void openPicker()}>
          <Library />
          Choisir dans la bibliothèque
        </Button>
        <Button variant="outline" size="sm" onClick={() => onChange([...rows, { ...emptyRow }])}>
          + Ligne vide
        </Button>
      </div>
      {pickerOpen && library.exercises ? (
        <ExerciseLibraryPicker
          exercises={library.exercises}
          onClose={() => setPickerOpen(false)}
          onAdd={(exercises) => {
            onChange(addRows(rows, exercises.map(rowFromLibrary)))
            setPickerOpen(false)
          }}
        />
      ) : null}
    </div>
  )
}
