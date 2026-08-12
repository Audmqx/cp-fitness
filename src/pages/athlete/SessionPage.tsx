import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { fetchClientProgram } from '@/api/clientApi'
import type { ClientProgramView, WorkoutLogEntry } from '@/api/clientApi'
import { getCachedProgram, queueWorkoutLog, setCachedProgram } from '@/db/local'
import { useOfflineSync } from '@/hooks/useOfflineSync'
import { useCountdown, formatSeconds } from '@/hooks/useCountdown'
import { CountdownBar } from '@/components/athlete/CountdownBar'
import {
  buildWorkoutPages,
  countTotalSets,
  isTimedRow,
  parseDurationSeconds,
  parseRestSeconds,
  rowSetCount,
  type ExerciseItem,
  type WorkoutPage,
} from '@/lib/workout'

type SetSlot = { load: string; reps: string; note: string } | null

export function SessionPage() {
  const navigate = useNavigate()
  const { syncNow } = useOfflineSync()
  const [program, setProgram] = useState<ClientProgramView | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null)
  const [phase, setPhase] = useState<'gate' | 'active' | 'summary'>('gate')
  const [pageIndex, setPageIndex] = useState(0)
  const [slots, setSlots] = useState<Record<string, SetSlot[]>>({})
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [rating, setRating] = useState<number | null>(null)
  const [painPresent, setPainPresent] = useState(false)
  const [painZone, setPainZone] = useState('')
  const [comment, setComment] = useState('')
  const [sessionStartAt, setSessionStartAt] = useState<number | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  const pendingChronoCompletion = useRef<(() => void) | null>(null)
  const countdown = useCountdown(() => {
    pendingChronoCompletion.current?.()
    pendingChronoCompletion.current = null
  })

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchClientProgram()
        await setCachedProgram(data)
        setProgram(data)
      } catch {
        const cached = await getCachedProgram()
        setProgram(cached)
        if (!cached) {
          toast.error('Impossible de charger le programme, réessaie en ligne')
        }
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  useEffect(() => {
    if (program && !selectedSessionId && program.sessions.length > 0) {
      setSelectedSessionId(program.sessions[0].id)
    }
  }, [program, selectedSessionId])

  useEffect(() => {
    if (phase !== 'active' || sessionStartAt === null) return
    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - sessionStartAt) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [phase, sessionStartAt])

  const selectedSession = program?.sessions.find((session) => session.id === selectedSessionId) ?? program?.sessions[0]
  const pages = useMemo<WorkoutPage[]>(() => (selectedSession ? buildWorkoutPages(selectedSession) : []), [selectedSession])
  const totalSets = selectedSession ? countTotalSets(selectedSession) : 0
  const doneSets = Object.values(slots).reduce((sum, rowSlots) => sum + rowSlots.filter(Boolean).length, 0)

  function handleSelectSession(sessionId: string) {
    setSelectedSessionId(sessionId)
    setPageIndex(0)
    setSlots({})
    setPhase('gate')
    setSessionStartAt(null)
    countdown.stop()
  }

  function startSession() {
    setPhase('active')
    setPageIndex(0)
    setSessionStartAt(Date.now())
    setElapsedSeconds(0)
  }

  function setSlot(rowKey: string, slotIndex: number, value: SetSlot) {
    setSlots((prev) => {
      const current = prev[rowKey] ? [...prev[rowKey]] : []
      current[slotIndex] = value
      return { ...prev, [rowKey]: current }
    })
  }

  function validateSlot(rowKey: string, slotIndex: number, load: string, reps: string, note: string, restSeconds: number) {
    setSlot(rowKey, slotIndex, { load, reps, note })
    if (restSeconds > 0) {
      countdown.start(restSeconds, `Récup S${slotIndex + 1}`)
    }
  }

  function validateTimedSlot(rowKey: string, durationLabel: string) {
    setSlot(rowKey, 0, { load: '', reps: durationLabel, note: '' })
  }

  function startExerciseChrono(rowKey: string, seconds: number, label: string) {
    pendingChronoCompletion.current = () => validateTimedSlot(rowKey, label)
    countdown.start(seconds, label, 3)
  }

  function goToPage(index: number) {
    if (index < 0 || index >= pages.length) return
    setPageIndex(index)
    countdown.stop()
  }

  async function handleConfirmFinish() {
    setConfirmOpen(false)
    setPhase('summary')
  }

  async function handleSubmitSummary() {
    if (!program) return
    const sets: Record<string, { load: string; reps: string; note: string }[]> = {}
    let totalSetsDone = 0
    let totalKg = 0
    let hasKg = true
    pages.forEach((page) => {
      if (page.type !== 'exercise') return
      page.items.forEach((item) => {
        const rowSlots = slots[item.rowKey] ?? []
        const done = rowSlots.filter((slot): slot is NonNullable<SetSlot> => Boolean(slot))
        if (done.length === 0) return
        sets[item.row.exercise] = done
        totalSetsDone += done.length
        done.forEach((slot) => {
          const load = parseFloat(slot.load)
          const reps = parseFloat(slot.reps)
          if (Number.isFinite(load) && Number.isFinite(reps)) {
            totalKg += load * reps
          } else {
            hasKg = false
          }
        })
      })
    })

    const entry: WorkoutLogEntry = {
      clientUuid: crypto.randomUUID(),
      performedAt: new Date().toISOString(),
      durationMinutes: sessionStartAt ? Math.max(1, Math.round(elapsedSeconds / 60)) : null,
      sets,
      totalSets: totalSetsDone,
      totalKg: hasKg && totalKg > 0 ? totalKg : null,
      rating,
      painPresent,
      painZone: painPresent ? painZone || null : null,
      comment: comment.trim() || null,
    }

    await queueWorkoutLog(entry)
    if (navigator.onLine) {
      void syncNow()
    }
    toast.success(navigator.onLine ? 'Séance enregistrée' : 'Séance enregistrée, sera synchronisée dès le retour en ligne')

    setPhase('gate')
    setPageIndex(0)
    setSlots({})
    setSessionStartAt(null)
    setRating(null)
    setPainPresent(false)
    setPainZone('')
    setComment('')
    navigate('/resume')
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Chargement du programme…</p>
  }

  if (!program || program.sessions.length === 0) {
    return <p className="text-sm text-muted-foreground">Aucun programme disponible pour le moment.</p>
  }

  if (!selectedSession) {
    return null
  }

  const currentPage = pages[pageIndex]
  const isLastPage = pageIndex === pages.length - 1
  const hasAnyValidatedSet = doneSets > 0

  return (
    <div className="flex flex-col gap-3 pb-4">
      {phase === 'active' ? (
        <CountdownBar
          phase={countdown.phase}
          secondsLeft={countdown.secondsLeft}
          total={countdown.total}
          label={countdown.label}
          onStop={countdown.stop}
        />
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2 overflow-x-auto">
          {program.sessions.map((session) => (
            <Button
              key={session.id}
              size="sm"
              variant={session.id === selectedSessionId ? 'default' : 'outline'}
              onClick={() => handleSelectSession(session.id)}
            >
              {session.label}
            </Button>
          ))}
        </div>
        {phase === 'active' ? (
          <span className="whitespace-nowrap text-sm tabular-nums text-muted-foreground">{formatSeconds(elapsedSeconds)}</span>
        ) : null}
      </div>

      {totalSets > 0 ? (
        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary transition-all" style={{ width: `${(doneSets / totalSets) * 100}%` }} />
          </div>
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {doneSets} / {totalSets} séries
          </span>
        </div>
      ) : null}

      {phase === 'gate' ? (
        <Card className="border-primary/40 bg-primary/5">
          <CardContent className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm text-muted-foreground">Prêt à commencer ?</p>
              <p className="text-lg font-semibold">{selectedSession.label}</p>
            </div>
            <Button size="lg" onClick={startSession}>
              ▶ Commencer
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {phase === 'active' && currentPage ? (
        <>
          {currentPage.type === 'exercise' ? (
            <ExercisePageCard
              page={currentPage}
              slots={slots}
              onValidateSlot={(rowKey, slotIndex, load, reps, note, restSeconds) =>
                validateSlot(rowKey, slotIndex, load, reps, note, restSeconds)
              }
              onStartChrono={(rowKey, seconds, label) => startExerciseChrono(rowKey, seconds, label)}
              countdownActive={countdown.phase !== 'idle'}
            />
          ) : (
            <TextPageCard page={currentPage} />
          )}

          <div className="flex items-center justify-center gap-4">
            <Button variant="outline" size="icon" disabled={pageIndex === 0} onClick={() => goToPage(pageIndex - 1)}>
              ←
            </Button>
            <span className="text-sm text-muted-foreground">
              {pageIndex + 1} / {pages.length}
            </span>
            <Button variant="outline" size="icon" disabled={pageIndex === pages.length - 1} onClick={() => goToPage(pageIndex + 1)}>
              →
            </Button>
          </div>

          {isLastPage ? (
            <Button size="lg" disabled={!hasAnyValidatedSet} onClick={() => setConfirmOpen(true)}>
              Terminer la séance
            </Button>
          ) : null}
        </>
      ) : null}

      {phase === 'summary' ? (
        <SummaryForm
          rating={rating}
          onRating={setRating}
          painPresent={painPresent}
          onPainPresent={setPainPresent}
          painZone={painZone}
          onPainZone={setPainZone}
          comment={comment}
          onComment={setComment}
          onSubmit={() => void handleSubmitSummary()}
        />
      ) : null}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>✅ Terminer la séance ?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Tes résultats seront enregistrés et synchronisés avec ton coach.
          </p>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button className="w-full" onClick={() => void handleConfirmFinish()}>
              Enregistrer la séance
            </Button>
            <Button className="w-full" variant="outline" onClick={() => setConfirmOpen(false)}>
              Continuer la séance
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface ExercisePageCardProps {
  page: Extract<WorkoutPage, { type: 'exercise' }>
  slots: Record<string, SetSlot[]>
  onValidateSlot: (rowKey: string, slotIndex: number, load: string, reps: string, note: string, restSeconds: number) => void
  onStartChrono: (rowKey: string, seconds: number, label: string) => void
  countdownActive: boolean
}

function ExercisePageCard({ page, slots, onValidateSlot, onStartChrono, countdownActive }: ExercisePageCardProps) {
  return (
    <div className="flex flex-col gap-3">
      {page.items.map((item) => (
        <ExerciseCard
          key={item.rowKey}
          item={item}
          slotValues={slots[item.rowKey] ?? []}
          onValidateSlot={(slotIndex, load, reps, note) =>
            onValidateSlot(item.rowKey, slotIndex, load, reps, note, parseRestSeconds(item.row.rest))
          }
          onStartChrono={(seconds, label) => onStartChrono(item.rowKey, seconds, label)}
          countdownActive={countdownActive}
        />
      ))}
    </div>
  )
}

interface ExerciseCardProps {
  item: ExerciseItem
  slotValues: SetSlot[]
  onValidateSlot: (slotIndex: number, load: string, reps: string, note: string) => void
  onStartChrono: (seconds: number, label: string) => void
  countdownActive: boolean
}

function ExerciseCard({ item, slotValues, onValidateSlot, onStartChrono, countdownActive }: ExerciseCardProps) {
  const { row, blockTitle } = item
  const timed = isTimedRow(row)
  const setCount = rowSetCount(row)
  const durationSeconds = timed ? (parseDurationSeconds(row.reps) ?? 0) : 0

  return (
    <Card>
      <CardHeader className="gap-1 pb-2">
        <span className="w-fit rounded-full border bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
          {blockTitle}
        </span>
        <CardTitle className="text-lg">{row.exercise}</CardTitle>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="rounded-full bg-muted px-2 py-0.5">
            {row.sets} x {row.reps}
          </span>
          {row.rir ? <span className="rounded-full bg-muted px-2 py-0.5">RIR {row.rir}</span> : null}
          {row.rest ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">{row.rest}</span> : null}
        </div>
        {row.note ? <p className="text-sm text-muted-foreground">{row.note}</p> : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {timed
          ? Array.from({ length: setCount }, (_, slotIndex) => (
              <TimedSetRow
                key={slotIndex}
                slotIndex={slotIndex}
                setCount={setCount}
                durationSeconds={durationSeconds}
                durationLabel={row.reps}
                done={slotValues[slotIndex] ?? null}
                disabled={countdownActive}
                onStart={() => onStartChrono(durationSeconds, row.reps)}
              />
            ))
          : Array.from({ length: setCount }, (_, slotIndex) => (
              <RepSetRow
                key={slotIndex}
                slotIndex={slotIndex}
                setCount={setCount}
                targetReps={row.reps}
                done={slotValues[slotIndex] ?? null}
                onValidate={(load, reps, note) => onValidateSlot(slotIndex, load, reps, note)}
              />
            ))}
      </CardContent>
    </Card>
  )
}

function RepSetRow({
  slotIndex,
  setCount,
  targetReps,
  done,
  onValidate,
}: {
  slotIndex: number
  setCount: number
  targetReps: string
  done: SetSlot
  onValidate: (load: string, reps: string, note: string) => void
}) {
  const [load, setLoad] = useState('')
  const [reps, setReps] = useState('')
  const [note, setNote] = useState('')

  if (done) {
    return (
      <div className="rounded-lg border border-primary/50 bg-primary/5 p-3">
        <p className="text-xs font-semibold text-muted-foreground">
          Série {slotIndex + 1} / {setCount}
        </p>
        <div className="mt-2 flex items-center justify-between">
          <div>
            <span className="text-lg font-bold text-primary">{done.load || '—'}kg</span>
            <span className="ml-2 text-sm text-muted-foreground">x{done.reps}</span>
          </div>
          <span className="text-sm text-primary">✓ Fait</span>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs font-semibold text-muted-foreground">
        Série {slotIndex + 1} / {setCount} <span className="text-primary">{targetReps}</span>
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Charge (kg)</p>
          <Input inputMode="decimal" placeholder="kg" value={load} onChange={(event) => setLoad(event.target.value)} />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Reps faites</p>
          <Input inputMode="numeric" placeholder={targetReps} value={reps} onChange={(event) => setReps(event.target.value)} />
        </div>
      </div>
      <Input className="mt-2" placeholder="Note..." value={note} onChange={(event) => setNote(event.target.value)} />
      <Button className="mt-2 w-full" disabled={!reps.trim()} onClick={() => onValidate(load, reps, note)}>
        Valider série {slotIndex + 1}
      </Button>
    </div>
  )
}

function TimedSetRow({
  slotIndex,
  setCount,
  durationLabel,
  done,
  disabled,
  onStart,
}: {
  slotIndex: number
  setCount: number
  durationSeconds: number
  durationLabel: string
  done: SetSlot
  disabled: boolean
  onStart: () => void
}) {
  if (done) {
    return (
      <div className="rounded-lg border border-primary/50 bg-primary/5 p-3">
        <p className="text-xs font-semibold text-muted-foreground">
          Série {slotIndex + 1} / {setCount}
        </p>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-lg font-bold text-primary">{done.reps}</span>
          <span className="text-sm text-primary">✓ Fait</span>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs font-semibold text-muted-foreground">
        Série {slotIndex + 1} / {setCount} <span className="text-primary">{durationLabel}</span>
      </p>
      <Button className="mt-2 w-full" disabled={disabled} onClick={onStart}>
        ⏱ Démarrer le chrono ({durationLabel})
      </Button>
    </div>
  )
}

function TextPageCard({ page }: { page: Extract<WorkoutPage, { type: 'text' }> }) {
  const [lineIndex, setLineIndex] = useState(0)
  const line = page.lines[lineIndex] ?? ''

  return (
    <Card>
      <CardHeader className="pb-2">
        <span className="w-fit rounded-full border bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
          {page.blockTitle}
        </span>
        <CardTitle className="text-base">{line}</CardTitle>
      </CardHeader>
      {page.lines.length > 1 ? (
        <CardContent className="flex items-center justify-center gap-4 pt-0">
          <Button
            variant="outline"
            size="icon"
            disabled={lineIndex === 0}
            onClick={() => setLineIndex((current) => current - 1)}
          >
            ←
          </Button>
          <span className="text-sm text-muted-foreground">
            {lineIndex + 1} / {page.lines.length}
          </span>
          <Button
            variant="outline"
            size="icon"
            disabled={lineIndex === page.lines.length - 1}
            onClick={() => setLineIndex((current) => current + 1)}
          >
            →
          </Button>
        </CardContent>
      ) : null}
    </Card>
  )
}

interface SummaryFormProps {
  rating: number | null
  onRating: (value: number) => void
  painPresent: boolean
  onPainPresent: (value: boolean) => void
  painZone: string
  onPainZone: (value: string) => void
  comment: string
  onComment: (value: string) => void
  onSubmit: () => void
}

const RATING_LABELS = ['Difficile', 'Correcte', 'Bien', 'Excellent']

function SummaryForm({
  rating,
  onRating,
  painPresent,
  onPainPresent,
  painZone,
  onPainZone,
  comment,
  onComment,
  onSubmit,
}: SummaryFormProps) {
  return (
    <div className="flex flex-col gap-3">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Comment s'est passée cette séance ?</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-4 gap-2">
          {RATING_LABELS.map((label, index) => (
            <Button
              key={label}
              variant={rating === index + 1 ? 'default' : 'outline'}
              size="sm"
              onClick={() => onRating(index + 1)}
            >
              {label}
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Douleur ou gêne pendant la séance ?</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex gap-2">
            <Button variant={!painPresent ? 'default' : 'outline'} size="sm" onClick={() => onPainPresent(false)}>
              Non
            </Button>
            <Button variant={painPresent ? 'default' : 'outline'} size="sm" onClick={() => onPainPresent(true)}>
              Oui
            </Button>
          </div>
          {painPresent ? (
            <Input placeholder="Zone concernée" value={painZone} onChange={(event) => onPainZone(event.target.value)} />
          ) : null}
        </CardContent>
      </Card>

      <div>
        <p className="mb-1 text-sm text-muted-foreground">Un commentaire pour ton coach ? (optionnel)</p>
        <Textarea
          placeholder="Fatigue inhabituelle, sensations particulières..."
          value={comment}
          onChange={(event) => onComment(event.target.value)}
        />
      </div>

      <Button size="lg" onClick={onSubmit}>
        Envoyer mes résultats au coach
      </Button>
    </div>
  )
}
