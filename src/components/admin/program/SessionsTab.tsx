import { useState } from 'react'
import { ArrowDown, ArrowUp, BookmarkPlus, Calculator, ChevronDown, Copy, LayoutTemplate, Library, Replace, TrendingUp, X } from 'lucide-react'
import { toast } from 'sonner'
import { FieldCard, type CardField } from '@/components/admin/FieldCard'
import { CopySessionsDialog, type CopyRequest } from '@/components/admin/program/CopySessionsDialog'
import { ExerciseLibraryPicker } from '@/components/admin/program/ExerciseLibraryPicker'
import { LimitsNote } from '@/components/admin/program/LimitsNote'
import { NextMonthDialog } from '@/components/admin/program/NextMonthDialog'
import { OneRmDialog } from '@/components/admin/program/OneRmDialog'
import { ReplaceExerciseDialog } from '@/components/admin/program/ReplaceExerciseDialog'
import { ChooseTemplateDialog } from '@/components/admin/templates/ChooseTemplateDialog'
import { SaveTemplateDialog } from '@/components/admin/templates/SaveTemplateDialog'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { ProgramBlock, ProgramExerciseRow, ProgramSession } from '@/api/coachApi'
import { useExerciseLibrary, type ExerciseLibrary } from '@/hooks/useExerciseLibrary'
import { addRows, hasExercise, rowFromLibrary } from '@/lib/library'
import { replaceRow } from '@/lib/exercise-movement'
import { changeText } from '@/lib/next-month'
import type { Limit } from '@/lib/limits'
import { appendSessions, blockHasContent, copySchedule, hasContent, newSessionId, nextSessionLabel, plannedDays, removeSession, renameSession, type PlanData } from '@/lib/sessions'
import { hasPlan } from '@/lib/templates'

interface SessionsTabProps {
  /** Absent quand on modifie un modèle : ni copie depuis un client, ni modèle à choisir. */
  clientId?: number
  program: PlanData
  /** Points à garder sous les yeux pour ce client. */
  limits?: Limit[]
  /** Accord santé du client. Absent pour un mineur ou un modèle : pas de suite proposée. */
  nextMonth?: { healthAllowed: boolean; ageKnown: boolean }
  onChange: (patch: Partial<PlanData>) => void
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

const NO_LIMITS: Limit[] = []

export function SessionsTab({ clientId, program, limits = NO_LIMITS, nextMonth, onChange }: SessionsTabProps) {
  const sessions = program.sessions
  const library = useExerciseLibrary()
  const [activeIndex, setActiveIndex] = useState(0)
  const [dialog, setDialog] = useState<'copy' | 'template' | 'save' | 'next' | 'load' | null>(null)
  const clampedIndex = Math.min(activeIndex, Math.max(sessions.length - 1, 0))
  const active = sessions[clampedIndex]

  function updateSessions(next: ProgramSession[]) {
    onChange({ sessions: next })
  }

  function addSession() {
    updateSessions([...sessions, { id: newSessionId(), label: nextSessionLabel(sessions), subtitle: '', blocks: [] }])
    setActiveIndex(sessions.length)
  }

  function duplicateSession(session: ProgramSession) {
    updateSessions(appendSessions(sessions, [session], { keepPersonal: true }))
    setActiveIndex(sessions.length)
  }

  function copyFromClient({ sessions: added, keepPersonal, planFrom }: CopyRequest) {
    const next = appendSessions(sessions, added, { keepPersonal })
    onChange({
      sessions: next,
      ...(planFrom ? { phases: planFrom.phases, weeklySchedule: copySchedule(planFrom.weeklySchedule, added, next) } : {}),
    })
    if (added.length > 0) setActiveIndex(sessions.length)
    setDialog(null)
    toast.info('Copie ajoutée. Vérifiez-la, puis gardez-la en brouillon ou publiez-la.')
  }

  function applyTemplate(plan: PlanData, mode: 'replace' | 'append') {
    onChange(mode === 'replace' ? plan : { sessions: appendSessions(sessions, plan.sessions, { keepPersonal: true }) })
    setActiveIndex(mode === 'replace' ? 0 : sessions.length)
    setDialog(null)
    toast.success('Modèle ajouté. Relisez chaque séance et choisissez les charges et la date de début (onglet Phases), puis publiez.')
  }

  const close = () => setDialog(null)
  const dialogs = (
    <>
      {dialog === 'copy' && clientId !== undefined ? <CopySessionsDialog clientId={clientId} onClose={close} onCopy={copyFromClient} /> : null}
      {dialog === 'template' ? <ChooseTemplateDialog limits={limits} hasProgram={hasPlan(program)} onClose={close} onUse={applyTemplate} /> : null}
      {dialog === 'next' && clientId !== undefined && nextMonth ? (
        <NextMonthDialog
          clientId={clientId}
          sessions={sessions}
          limits={limits}
          healthAllowed={nextMonth.healthAllowed}
          onClose={close}
          onApply={(next, applied) => {
            updateSessions(next)
            close()
            toast.success('Séances modifiées. Relisez, puis publiez.', {
              description: applied.map((item) => `${item.exercise} : ${changeText(item)}`).join(' ; '),
              duration: 12000,
            })
          }}
        />
      ) : null}
      {dialog === 'load' ? <OneRmDialog onClose={close} /> : null}
      {dialog === 'save' ? <SaveTemplateDialog plan={program} library={library.exercises ?? []} onClose={close} /> : null}
    </>
  )

  function deleteSession(session: ProgramSession) {
    const days = plannedDays(program, session.id).filter(Boolean)
    const planned = days.length > 0 ? ` Elle est prévue au planning : ${days.join(', ')}.` : ''
    const name = session.label || 'cette séance'
    if ((hasContent(session) || days.length > 0) && !window.confirm(`Supprimer « ${name} » et tous ses exercices ?${planned}`)) return
    onChange(removeSession(program, session.id))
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
        <LimitsNote limits={limits} />
        <p className="text-sm text-muted-foreground">Aucune séance pour l'instant.</p>
        <div className="flex flex-wrap gap-2">
          {clientId === undefined ? null : (
            <Button className="h-11" onClick={() => setDialog('template')}>
              <LayoutTemplate />
              Partir d’un modèle
            </Button>
          )}
          <Button variant="outline" className="h-11" onClick={addSession}>
            + Séance vide
          </Button>
          {clientId === undefined ? null : (
            <Button variant="outline" className="h-11" onClick={() => setDialog('copy')}>
              <Copy />
              Copier depuis un autre client
            </Button>
          )}
        </div>
        {dialogs}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <LimitsNote limits={limits} />
      <div className="flex flex-wrap items-center gap-2">
        {sessions.map((session, index) => (
          <Button
            key={session.id}
            type="button"
            variant={index === clampedIndex ? 'default' : 'outline'}
            size="sm" className="h-11 sm:h-7"
            onClick={() => setActiveIndex(index)}
          >
            {session.label || 'Séance sans nom'}
          </Button>
        ))}
        <Button variant="outline" size="sm" className="h-11 sm:h-7" onClick={addSession}>
          + Séance
        </Button>
      </div>
      {clientId === undefined ? null : (
        <div className="flex flex-wrap gap-2">
          {nextMonth ? (
            <Button variant="outline" size="sm" className="h-11 sm:h-7" onClick={() => (nextMonth.ageKnown ? setDialog('next') : toast.info('Indiquez d’abord l’âge du client dans son profil.'))}>
              <TrendingUp />
              Préparer la suite
            </Button>
          ) : null}
          <Button variant="outline" size="sm" className="h-11 sm:h-7" onClick={() => setDialog('template')}>
            <LayoutTemplate />
            Partir d’un modèle
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-11 sm:h-7">
                Plus
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-auto">
              {nextMonth ? (
                <DropdownMenuItem className="min-h-11" onSelect={() => setDialog('load')}>
                  <Calculator />
                  Calculer une charge
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem className="min-h-11" onSelect={() => setDialog('copy')}>
                <Copy />
                Copier depuis un autre client
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-11" onSelect={() => setDialog('save')}>
                <BookmarkPlus />
                Garder comme modèle
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      {dialogs}

      {active && (
        <div className="flex flex-col gap-4 rounded-lg border p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex basis-full flex-col gap-1.5 sm:basis-auto">
              <Label>Nom</Label>
              <Input value={active.label} onChange={(event) => onChange(renameSession(program, active.id, event.target.value))} />
            </div>
            <div className="flex flex-1 basis-full flex-col gap-1.5 sm:basis-0">
              <Label>Sous-titre</Label>
              <Input
                value={active.subtitle}
                onChange={(event) => updateSession(clampedIndex, { subtitle: event.target.value })}
              />
            </div>
            <Button aria-label="Monter" variant="outline" size="icon-sm" className="size-11 shrink-0 sm:size-7" onClick={() => moveSession(clampedIndex, -1)} disabled={clampedIndex === 0}>
              <ArrowUp />
            </Button>
            <Button
              aria-label="Descendre"
              variant="outline"
              size="icon-sm" className="size-11 shrink-0 sm:size-7"
              onClick={() => moveSession(clampedIndex, 1)}
              disabled={clampedIndex === sessions.length - 1}
            >
              <ArrowDown />
            </Button>
            <Button variant="outline" size="sm" className="h-11 sm:h-7" onClick={() => duplicateSession(active)}>
              Dupliquer
            </Button>
            <Button variant="destructive" size="sm" className="h-11 sm:h-7" onClick={() => deleteSession(active)}>
              Supprimer la séance
            </Button>
          </div>

          <BlocksEditor
            blocks={active.blocks}
            library={library}
            limits={limits}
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
  limits: Limit[]
  onChange: (blocks: ProgramBlock[]) => void
}

function BlocksEditor({ blocks, library, limits, onChange }: BlocksEditorProps) {
  function update(index: number, patch: Partial<ProgramBlock>) {
    onChange(blocks.map((block, i) => (i === index ? { ...block, ...patch } : block)))
  }

  function remove(index: number) {
    const block = blocks[index]
    if (blockHasContent(block) && !window.confirm(`Supprimer le bloc « ${block.title || 'sans titre'} » et tout son contenu ?`)) return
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
            <Button aria-label="Monter" variant="outline" size="icon-sm" className="size-11 shrink-0 sm:size-7" onClick={() => move(index, -1)} disabled={index === 0}>
              <ArrowUp />
            </Button>
            <Button aria-label="Descendre" variant="outline" size="icon-sm" className="size-11 shrink-0 sm:size-7" onClick={() => move(index, 1)} disabled={index === blocks.length - 1}>
              <ArrowDown />
            </Button>
            <Button variant="destructive" size="sm" className="h-11 sm:h-7" onClick={() => remove(index)}>
              Supprimer le bloc
            </Button>
          </div>

          {block.isText ? (
            <TextLinesEditor lines={block.lines ?? []} onChange={(lines) => update(index, { lines })} />
          ) : (
            <ExerciseRowsEditor rows={block.rows ?? []} library={library} limits={limits} onChange={(rows) => update(index, { rows })} />
          )}
        </div>
      ))}

      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="h-11 sm:h-7" onClick={() => onChange([...blocks, { title: 'Nouveau bloc', isText: false, rows: [{ ...emptyRow }] }])}>
          + Bloc exercices
        </Button>
        <Button variant="outline" size="sm" className="h-11 sm:h-7" onClick={() => onChange([...blocks, { title: 'Notes', isText: true, lines: [''] }])}>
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
    if (lines[index].trim() && !window.confirm(`Effacer « ${lines[index]} » ?`)) return
    onChange(lines.filter((_, i) => i !== index))
  }

  return (
    <div className="mt-3 flex flex-col gap-2">
      {lines.map((line, index) => (
        <div key={index} className="flex items-center gap-2">
          <Input value={line} onChange={(event) => update(index, event.target.value)} />
          <Button aria-label="Supprimer" variant="destructive" size="icon-sm" className="size-11 shrink-0 sm:size-7" onClick={() => remove(index)}>
            <X />
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange([...lines, ''])} className="h-11 self-start sm:h-7">
        + Ligne
      </Button>
    </div>
  )
}

const ROW_FIELDS: CardField<keyof ProgramExerciseRow>[] = [
  { key: 'exercise', label: 'Exercice', span: 'col-span-6' },
  { key: 'sets', label: 'Séries', span: 'col-span-2' },
  { key: 'reps', label: 'Reps', span: 'col-span-2' },
  { key: 'rir', label: 'RIR', span: 'col-span-2' },
  { key: 'rest', label: 'Repos', span: 'col-span-3' },
  { key: 'load', label: 'Charge', span: 'col-span-3' },
  { key: 'note', label: 'Note', span: 'col-span-6' },
  { key: 'videoUrl', label: 'Vidéo', span: 'col-span-6' },
]

/** Sur ordinateur : de la place pour le nom et la note, peu pour les chiffres. */
const COLUMN_WIDTH: Partial<Record<keyof ProgramExerciseRow, string>> = {
  exercise: 'min-w-52',
  sets: 'w-14',
  reps: 'w-28',
  rir: 'w-14',
  rest: 'w-20',
  load: 'w-24',
  note: 'min-w-44',
}

interface ExerciseRowsEditorProps {
  rows: ProgramExerciseRow[]
  library: ExerciseLibrary
  limits: Limit[]
  onChange: (rows: ProgramExerciseRow[]) => void
}

function ExerciseRowsEditor({ rows, library, limits, onChange }: ExerciseRowsEditorProps) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const [replacing, setReplacing] = useState<number | null>(null)

  async function openLibrary(open: () => void) {
    if ((await library.refresh()) || library.exercises) {
      open()
    } else {
      toast.error('Impossible de charger la bibliothèque.')
    }
  }

  function update(index: number, patch: Partial<ProgramExerciseRow>) {
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  function remove(index: number) {
    const filled = Object.values(rows[index]).some((text) => (text ?? '').trim() !== '')
    const name = rows[index].exercise?.trim() || 'cet exercice'
    if (filled && !window.confirm(`Retirer « ${name} » de la séance ?`)) return
    onChange(rows.filter((_, i) => i !== index))
  }

  function rowActions(row: ProgramExerciseRow, index: number) {
    return (
      <div className="flex gap-1">
        {row.exercise?.trim() ? (
          <Button
            variant="outline"
            size="sm" className="h-11 sm:h-7"
            aria-label={`Remplacer ${row.exercise}`}
            title="Remplacer par un exercice proche"
            onClick={() => void openLibrary(() => setReplacing(index))}
          >
            <Replace className="hidden sm:block" />
            Remplacer
          </Button>
        ) : null}
        <Button
          variant="destructive"
          size="icon-sm" className="size-11 shrink-0 sm:size-7"
          aria-label="Supprimer l'exercice"
          onClick={() => remove(index)}
        >
          <X />
        </Button>
        {library.exercises && row.exercise.trim() && !hasExercise(library.exercises, row.exercise) ? (
          <Button
            variant="outline"
            size="icon-sm" className="size-11 shrink-0 sm:size-7"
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
          <FieldCard
            key={index}
            title={`Exercice ${index + 1}`}
            actions={rowActions(row, index)}
            fields={ROW_FIELDS}
            values={row}
            onChange={(key, value) => update(index, { [key]: value })}
          />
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
                      className={COLUMN_WIDTH[field.key] ?? 'min-w-24'}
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
        <Button variant="outline" size="sm" className="h-11 sm:h-7" onClick={() => void openLibrary(() => setPickerOpen(true))}>
          <Library />
          Choisir dans la bibliothèque
        </Button>
        <Button variant="outline" size="sm" className="h-11 sm:h-7" onClick={() => onChange([...rows, { ...emptyRow }])}>
          + Ligne vide
        </Button>
      </div>
      {replacing !== null && rows[replacing] && library.exercises ? (
        <ReplaceExerciseDialog
          exercise={rows[replacing].exercise}
          library={library.exercises}
          others={rows.filter((_, index) => index !== replacing).map((row) => row.exercise)}
          limits={limits}
          onClose={() => setReplacing(null)}
          onChoose={(exercise) => {
            onChange(rows.map((row, index) => (index === replacing ? replaceRow(row, exercise) : row)))
            setReplacing(null)
          }}
        />
      ) : null}
      {pickerOpen && library.exercises ? (
        <ExerciseLibraryPicker
          exercises={library.exercises}
          limits={limits}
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
