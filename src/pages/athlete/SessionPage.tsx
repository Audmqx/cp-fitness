import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Clock, PartyPopper, Play, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { fetchClientProgram } from '@/api/clientApi'
import type { ClientProgramView, WorkoutLogEntry } from '@/api/clientApi'
import {
  clearSavedProgress,
  getCachedProgram,
  getSavedProgress,
  queueWorkoutLog,
  setCachedProgram,
  setSavedProgress,
  type SavedSessionProgress,
} from '@/db/local'
import { useOfflineSync } from '@/hooks/useOfflineSync'
import { useCountdown, formatSeconds } from '@/hooks/useCountdown'
import { CountdownBar } from '@/components/athlete/CountdownBar'
import { ExercisePageCard } from '@/components/athlete/ExerciseCard'
import { TextPageCard } from '@/components/athlete/TextPageCard'
import { SummaryForm } from '@/components/athlete/SummaryForm'
import { buildWorkoutPages, countTotalSets, type WorkoutPage } from '@/lib/workout'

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
  const [resumeRecord, setResumeRecord] = useState<SavedSessionProgress | null>(null)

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
    void getSavedProgress().then(setResumeRecord)
  }, [])

  useEffect(() => {
    if (phase !== 'active' || sessionStartAt === null) return
    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - sessionStartAt) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [phase, sessionStartAt])

  useEffect(() => {
    if (phase === 'gate' || !selectedSessionId || sessionStartAt === null) return
    void setSavedProgress({ sessionId: selectedSessionId, pageIndex, slots, sessionStartAt })
  }, [phase, selectedSessionId, pageIndex, slots, sessionStartAt])

  const selectedSession = program?.sessions.find((session) => session.id === selectedSessionId) ?? program?.sessions[0]
  const pages = useMemo<WorkoutPage[]>(() => (selectedSession ? buildWorkoutPages(selectedSession) : []), [selectedSession])
  const totalSets = selectedSession ? countTotalSets(selectedSession) : 0
  const doneSets = Object.values(slots).reduce((sum, rowSlots) => sum + rowSlots.filter(Boolean).length, 0)

  function handleSelectSession(sessionId: string) {
    if (phase !== 'gate' && selectedSessionId && sessionStartAt !== null) {
      setResumeRecord({ key: 'current', sessionId: selectedSessionId, pageIndex, slots, sessionStartAt, savedAt: new Date().toISOString() })
    }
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

  function resumeSavedProgress() {
    if (!resumeRecord) return
    setSelectedSessionId(resumeRecord.sessionId)
    setSlots(resumeRecord.slots)
    setPageIndex(resumeRecord.pageIndex)
    setSessionStartAt(resumeRecord.sessionStartAt)
    setElapsedSeconds(Math.floor((Date.now() - resumeRecord.sessionStartAt) / 1000))
    setPhase('active')
    setResumeRecord(null)
    countdown.stop()
  }

  function discardSavedProgress() {
    setResumeRecord(null)
    void clearSavedProgress()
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
    await clearSavedProgress()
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
    navigate('/entrainement/resume')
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
  const progressRatio = totalSets > 0 ? doneSets / totalSets : 0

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
          {program.sessions.map((session) => {
            const active = session.id === selectedSessionId
            return (
              <button
                key={session.id}
                onClick={() => handleSelectSession(session.id)}
                className={cnPill(active)}
              >
                {active ? (
                  <motion.span
                    layoutId="session-active-pill"
                    className="absolute inset-0 rounded-full bg-primary"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                ) : null}
                <span className="relative">{session.label}</span>
              </button>
            )
          })}
        </div>
        {phase === 'active' ? (
          <span className="whitespace-nowrap text-sm tabular-nums text-muted-foreground">{formatSeconds(elapsedSeconds)}</span>
        ) : null}
      </div>

      {totalSets > 0 ? (
        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full bg-primary"
              animate={{ width: `${progressRatio * 100}%` }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              style={progressRatio >= 1 ? { boxShadow: '0 0 12px 1px var(--primary)' } : undefined}
            />
          </div>
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {doneSets} / {totalSets} séries
          </span>
        </div>
      ) : null}

      {phase === 'gate' && resumeRecord && program ? (
        <ResumeBanner
          record={resumeRecord}
          program={program}
          onResume={resumeSavedProgress}
          onDiscard={discardSavedProgress}
        />
      ) : null}

      {phase === 'gate' ? (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <Card className="relative overflow-hidden border border-primary/30 bg-gradient-to-br from-primary/15 via-card to-card">
            <div
              aria-hidden
              className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-primary/25 blur-3xl"
            />
            <CardContent className="relative flex items-center justify-between gap-4 py-6">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Prêt à commencer ?</p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">{selectedSession.label}</p>
              </div>
              <motion.div whileTap={{ scale: 0.93 }}>
                <Button size="lg" className="gap-2 shadow-[0_10px_30px_-12px_var(--primary)]" onClick={startSession}>
                  <Play className="size-4 fill-current" />
                  Commencer
                </Button>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      ) : null}

      {phase === 'active' && currentPage ? (
        <>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={pageIndex}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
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
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-center gap-4">
            <Button variant="outline" size="icon" disabled={pageIndex === 0} onClick={() => goToPage(pageIndex - 1)}>
              <ChevronLeft className="size-4" />
            </Button>
            {pages.length <= 14 ? (
              <div className="flex items-center gap-1.5">
                {pages.map((_, index) => (
                  <span
                    key={index}
                    className={cnDot(index === pageIndex)}
                  />
                ))}
              </div>
            ) : (
              <span className="text-sm tabular-nums text-muted-foreground">
                {pageIndex + 1} / {pages.length}
              </span>
            )}
            <Button
              variant="outline"
              size="icon"
              disabled={pageIndex === pages.length - 1}
              onClick={() => goToPage(pageIndex + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>

          {isLastPage ? (
            <motion.div whileTap={hasAnyValidatedSet ? { scale: 0.98 } : undefined}>
              <Button
                size="lg"
                className="w-full shadow-[0_10px_30px_-12px_var(--primary)]"
                disabled={!hasAnyValidatedSet}
                onClick={() => setConfirmOpen(true)}
              >
                Terminer la séance
              </Button>
            </motion.div>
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
            <DialogTitle className="flex items-center gap-2">
              <motion.span
                initial={{ scale: 0, rotate: -15 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                className="flex size-7 items-center justify-center rounded-full bg-primary/15 text-primary"
              >
                <PartyPopper className="size-4" />
              </motion.span>
              Terminer la séance ?
            </DialogTitle>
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

interface ResumeBannerProps {
  record: SavedSessionProgress
  program: ClientProgramView
  onResume: () => void
  onDiscard: () => void
}

function formatElapsedSince(timestamp: number): string {
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000))
  if (minutes < 1) return 'à l’instant'
  if (minutes < 60) return `il y a ${minutes} min`
  return `il y a ${Math.floor(minutes / 60)} h`
}

function ResumeBanner({ record, program, onResume, onDiscard }: ResumeBannerProps) {
  const session = program.sessions.find((item) => item.id === record.sessionId)
  const totalSets = session ? countTotalSets(session) : 0
  const doneSets = Object.values(record.slots).reduce((sum, rowSlots) => sum + rowSlots.filter(Boolean).length, 0)

  return (
    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <Card className="border border-primary/40 bg-primary/5">
        <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Clock className="size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">
                {session?.label ?? 'Séance'} en cours — {formatElapsedSince(record.sessionStartAt)}
              </p>
              <p className="text-xs text-muted-foreground">
                {doneSets} / {totalSets} séries déjà validées
              </p>
            </div>
          </div>
          <div className="flex gap-2 sm:shrink-0">
            <Button size="sm" className="flex-1 gap-1.5 sm:flex-none" onClick={onResume}>
              <Play className="size-3.5 fill-current" />
              Reprendre
            </Button>
            <Button size="sm" variant="outline" className="flex-1 gap-1.5 sm:flex-none" onClick={onDiscard}>
              <RotateCcw className="size-3.5" />
              Recommencer
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

function cnPill(active: boolean) {
  return [
    'relative shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors',
    active ? 'text-primary-foreground' : 'border border-border/70 bg-card/60 text-muted-foreground hover:text-foreground',
  ].join(' ')
}

function cnDot(active: boolean) {
  return [
    'h-1.5 rounded-full transition-all duration-300',
    active ? 'w-4 bg-primary' : 'w-1.5 bg-muted',
  ].join(' ')
}
