import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Clock, Flag, Play, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { ClientProgramView, WorkoutLogEntry } from '@/api/clientApi'
import {
  clearSavedProgress,
  currentOwner,
  getSavedProgress,
  getSentLogs,
  queueWorkoutLog,
  setSavedProgress,
  type SavedSessionProgress,
  type SessionSummary,
} from '@/db/local'
import { useClientProgram } from '@/hooks/useClientProgram'
import { syncNow } from '@/hooks/useOfflineSync'
import { useQueuedLogs } from '@/hooks/useQueuedLogs'
import { useToday } from '@/hooks/useToday'
import { useCountdown, formatSeconds } from '@/hooks/useCountdown'
import { CountdownBar } from '@/components/athlete/CountdownBar'
import { ExercisePageCard } from '@/components/athlete/ExerciseCard'
import { TextPageCard } from '@/components/athlete/TextPageCard'
import { SessionHelp } from '@/components/athlete/SessionHelp'
import { InstallHint } from '@/components/athlete/InstallHint'
import { CheckinPrompt } from '@/components/athlete/CheckinPrompt'
import { SessionGate } from '@/components/athlete/SessionGate'
import { SummaryForm } from '@/components/athlete/SummaryForm'
import { useHealthConsent } from '@/stores/useHealthConsent'
import { positionText, programPosition } from '@/lib/program-weeks'
import { currentWeek, mergePerformed, suggestSession } from '@/lib/today'
import {
  buildWorkoutPages,
  countDoneSets,
  countTotalSets,
  findLastPerformance,
  firstIncompletePage,
  missingSetCount,
  movedRowKeys,
  plannedExercises,
  sessionEnd,
  sessionMinutes,
  setKey,
  summarizeSets,
  unsavedSets,
  type SetDraft,
  type SetSlot,
  type WorkoutPage,
} from '@/lib/workout'

const EMPTY_SUMMARY: SessionSummary = { rating: null, painPresent: null, painZone: '', comment: '' }

export function SessionPage() {
  const navigate = useNavigate()
  // Fixé à l'ouverture de la page : la séance reste au nom du client qui l'a commencée.
  const [owner] = useState(currentOwner)
  const consent = useHealthConsent((state) => state.consent?.status)
  const check = useHealthConsent((state) => state.consent?.check)
  // `undefined` : réponse pas encore connue sur cet appareil. On garde, mais on n'envoie pas.
  const healthRefused = consent !== undefined && consent !== 'granted'
  const { program, source, loading } = useClientProgram()
  // `null` tant que le client n'a rien choisi : la séance du jour est proposée.
  const [chosenSessionId, setSelectedSessionId] = useState<string | null>(null)
  const [phase, setPhase] = useState<'gate' | 'active' | 'summary'>('gate')
  const [pageIndex, setPageIndex] = useState(0)
  const [slots, setSlots] = useState<Record<string, SetSlot[]>>({})
  const [drafts, setDrafts] = useState<Record<string, SetDraft>>({})
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [doctorOpen, setDoctorOpen] = useState(false)
  const [answers, setAnswers] = useState(EMPTY_SUMMARY)
  // Sans accord sur les données de santé, aucune douleur n'est gardée ni envoyée.
  const summary = useMemo(() => (healthRefused ? { ...answers, painPresent: null, painZone: '' } : answers), [answers, healthRefused])
  const [sessionStartAt, setSessionStartAt] = useState<number | null>(null)
  // Heure de la dernière série, puis de la fin de séance.
  const [endedAt, setEndedAt] = useState<number | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [resumeRecord, setResumeRecord] = useState<SavedSessionProgress | null>(null)

  const queue = useQueuedLogs()
  const queuedLogs = queue ?? []
  const today = useToday()
  const { suggestion, week, performed } = useMemo(() => {
    const performed = mergePerformed(program?.recentSessions ?? [], queue ?? [], getSentLogs())
    const schedule = program?.weeklySchedule ?? []
    const sessions = program?.sessions ?? []
    return {
      performed,
      week: currentWeek(schedule, sessions, performed, today),
      suggestion: suggestSession(schedule, sessions, performed, today),
    }
  }, [program, queue, today])
  const selectedSessionId = chosenSessionId ?? suggestion?.sessionId ?? null

  const countdown = useCountdown()
  // Chrono d'un exercice au temps, à distinguer du repos entre deux séries.
  const [exerciseChrono, setExerciseChrono] = useState(false)
  const chronoRunning = exerciseChrono && countdown.phase !== 'idle'
  const submitting = useRef(false)

  useEffect(() => {
    void getSavedProgress(owner).then(setResumeRecord)
  }, [owner])

  useEffect(() => {
    if (phase !== 'active' || sessionStartAt === null) return
    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - sessionStartAt) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [phase, sessionStartAt])

  useEffect(() => {
    if (phase === 'gate' || !selectedSessionId || sessionStartAt === null) return
    void setSavedProgress({ sessionId: selectedSessionId, pageIndex, slots, drafts, phase, endedAt, summary, sessionStartAt }, owner)
  }, [phase, selectedSessionId, pageIndex, slots, drafts, endedAt, summary, sessionStartAt, owner])

  const selectedSession = program?.sessions.find((session) => session.id === selectedSessionId) ?? program?.sessions[0]
  const pages = useMemo<WorkoutPage[]>(() => (selectedSession ? buildWorkoutPages(selectedSession) : []), [selectedSession])
  const totalSets = selectedSession ? countTotalSets(selectedSession) : 0
  const doneSets = countDoneSets(slots)
  const unsaved = unsavedSets(slots, drafts)
  const missing = missingSetCount(pages, slots)
  const incomplete = missing > 0 || unsaved.length > 0
  const movedCount = movedRowKeys(pages, slots).length

  /** Une seule séance en cours est gardée : prévenir avant de l'effacer. */
  function confirmDiscard(): boolean {
    if (!resumeRecord) return true
    const done = countDoneSets(resumeRecord.slots)
    if (done === 0 && Object.keys(resumeRecord.drafts).length === 0) return true
    const label = program?.sessions.find((session) => session.id === resumeRecord.sessionId)?.label ?? 'Votre séance'
    const lost = done > 1 ? `${done} séries validées seront perdues` : done === 1 ? '1 série validée sera perdue' : 'ce que vous avez tapé sera perdu'
    return window.confirm(`${label} est déjà en cours : ${lost}. Effacer et recommencer ?`)
  }

  function handleSelectSession(sessionId: string) {
    if (phase === 'active' && sessionId === selectedSessionId) return
    if (phase !== 'gate' && selectedSessionId && sessionStartAt !== null) {
      setResumeRecord({ sessionId: selectedSessionId, pageIndex, slots, drafts, phase, endedAt, summary, sessionStartAt })
    }
    setSelectedSessionId(sessionId)
    setPageIndex(0)
    setSlots({})
    setDrafts({})
    setAnswers(EMPTY_SUMMARY)
    setPhase('gate')
    setSessionStartAt(null)
    countdown.stop()
  }

  function startSession() {
    if (!confirmDiscard()) return
    setResumeRecord(null)
    setSelectedSessionId(selectedSessionId)
    setPhase('active')
    setPageIndex(0)
    setSessionStartAt(Date.now())
    setEndedAt(null)
    setElapsedSeconds(0)
  }

  function resumeSavedProgress() {
    const session = program?.sessions.find((item) => item.id === resumeRecord?.sessionId)
    if (!resumeRecord || !session) return
    setSelectedSessionId(resumeRecord.sessionId)
    setSlots(resumeRecord.slots)
    setDrafts(resumeRecord.drafts)
    // Le coach a pu raccourcir la séance entre-temps.
    setPageIndex(Math.max(0, Math.min(resumeRecord.pageIndex, buildWorkoutPages(session).length - 1)))
    setSessionStartAt(resumeRecord.sessionStartAt)
    setElapsedSeconds(Math.floor((Date.now() - resumeRecord.sessionStartAt) / 1000))
    setAnswers(resumeRecord.summary)
    setPhase(resumeRecord.phase)
    setEndedAt(resumeRecord.endedAt)
    setResumeRecord(null)
    countdown.stop()
  }

  function discardSavedProgress() {
    if (!confirmDiscard()) return
    setResumeRecord(null)
    void clearSavedProgress(owner)
  }

  /** Gêne signalée pendant la séance : elle remplit déjà le bilan, qui part avec la séance. */
  function notePain(zone: string) {
    const exercises = currentPage?.type === 'exercise' ? currentPage.items.map((item) => item.row.exercise).join(' / ') : ''
    const line = exercises ? `${zone} (${exercises})` : zone
    setAnswers((prev) => ({ ...prev, painPresent: true, painZone: [prev.painZone, line].filter(Boolean).join(', ').slice(0, 255) }))
  }

  function setSlot(rowKey: string, slotIndex: number, value: SetSlot) {
    setSlots((prev) => {
      const current = prev[rowKey] ? [...prev[rowKey]] : []
      current[slotIndex] = value
      return { ...prev, [rowKey]: current }
    })
  }

  function dropDraft(rowKey: string, slotIndex: number) {
    setDrafts(({ [setKey(rowKey, slotIndex)]: _, ...rest }) => rest)
  }

  function validateSlot(rowKey: string, slotIndex: number, set: SetDraft, restSeconds: number) {
    const correcting = Boolean(slots[rowKey]?.[slotIndex])
    setSlot(rowKey, slotIndex, set)
    dropDraft(rowKey, slotIndex)
    if (!correcting) setEndedAt(Date.now())
    if (restSeconds > 0 && !correcting) {
      setExerciseChrono(false)
      countdown.start(restSeconds, `Repos après la série ${slotIndex + 1}`)
    }
  }

  function validateTimedSlot(rowKey: string, slotIndex: number, durationLabel: string) {
    setSlot(rowKey, slotIndex, { load: '', reps: durationLabel, note: '' })
    setEndedAt(Date.now())
  }

  function startExerciseChrono(rowKey: string, slotIndex: number, seconds: number, label: string) {
    setExerciseChrono(true)
    countdown.start(seconds, label, {
      prepareSeconds: 3,
      onComplete: () => validateTimedSlot(rowKey, slotIndex, label),
    })
  }

  function goToPage(index: number) {
    if (index < 0 || index >= pages.length) return
    setPageIndex(index)
    // Le repos continue d'un exercice à l'autre ; le chrono d'un exercice s'arrête avec lui.
    if (chronoRunning) countdown.stop()
  }

  /** Ramène au premier exercice où une série manque. */
  function backToSession() {
    setConfirmOpen(false)
    goToPage(firstIncompletePage(pages, slots))
  }

  function handleConfirmFinish() {
    countdown.stop()
    setConfirmOpen(false)
    setEndedAt((lastSetAt) => sessionEnd(lastSetAt, Date.now()))
    setPhase('summary')
  }

  async function handleSubmitSummary() {
    if (!program || submitting.current) return
    // Deux appuis rapides ne doivent pas enregistrer deux séances.
    submitting.current = true
    const { sets, totalSets: totalSetsDone, totalKg } = summarizeSets(pages, slots)

    const finishedAt = endedAt ?? Date.now()
    const painPresent = consent === 'granted' ? summary.painPresent : null
    const entry: WorkoutLogEntry = {
      clientUuid: crypto.randomUUID(),
      performedAt: new Date(finishedAt).toISOString(),
      sessionId: selectedSession?.id ?? null,
      sessionLabel: (selectedSession?.label ?? '').trim().slice(0, 255) || null,
      durationMinutes: sessionStartAt ? sessionMinutes(sessionStartAt, finishedAt) : null,
      sets,
      planned: selectedSession ? plannedExercises(selectedSession) : [],
      totalSets: totalSetsDone,
      totalKg,
      rating: summary.rating,
      painPresent,
      painZone: painPresent ? summary.painZone || null : null,
      comment: summary.comment.trim() || null,
    }

    try {
      await queueWorkoutLog(entry, owner)
    } catch {
      submitting.current = false
      toast.error('Séance non enregistrée. Réessayez.')
      return
    }
    await clearSavedProgress(owner)
    if (owner !== currentOwner()) {
      toast.info('Séance gardée sur cet appareil. Reconnectez-vous à votre compte pour l’envoyer à votre coach.', { duration: 10_000 })
    } else {
      void syncNow()
      toast.success(navigator.onLine ? 'Séance enregistrée' : 'Séance enregistrée. Elle partira dès le retour du réseau.')
    }

    setPhase('gate')
    setPageIndex(0)
    setSlots({})
    setDrafts({})
    setSessionStartAt(null)
    setAnswers(EMPTY_SUMMARY)
    navigate('/entrainement/resume')
  }

  if (loading || queue === null) {
    return <p className="text-sm text-muted-foreground">Chargement du programme…</p>
  }

  if (!program || program.sessions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {source === 'failed'
          ? 'Impossible de charger votre programme. Vérifiez votre réseau, puis rechargez la page.'
          : 'Aucun programme disponible pour le moment.'}
      </p>
    )
  }

  if (!selectedSession) {
    return null
  }

  const currentPage = pages[pageIndex]
  const position = programPosition(program.startDate, program.phases, today)
  const isLastPage = pageIndex === pages.length - 1
  const hasAnyValidatedSet = doneSets > 0
  const progressRatio = totalSets > 0 ? doneSets / totalSets : 0

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-3 pb-4">
      {phase === 'active' ? (
        <CountdownBar
          phase={countdown.phase}
          secondsLeft={countdown.secondsLeft}
          total={countdown.total}
          label={countdown.label}
          onStop={countdown.stop}
        />
      ) : null}

      <div className="-mx-4">
        <div className="flex items-center gap-2 overflow-x-auto px-4">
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
                    className="absolute inset-0 rounded-lg bg-primary"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                ) : null}
                <span className="relative">{session.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {totalSets > 0 && phase !== 'gate' ? (
        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full bg-primary"
              animate={{ width: `${progressRatio * 100}%` }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {doneSets} / {totalSets} séries
          </span>
          {phase === 'active' ? (
            <span className="text-sm tabular-nums" role="timer" aria-label="Durée de la séance">
              {formatSeconds(elapsedSeconds)}
            </span>
          ) : null}
        </div>
      ) : null}

      {phase === 'gate' && source === 'copy' ? (
        <p className="text-sm text-muted-foreground">
          Réseau lent ou absent : votre programme s’affiche depuis cet appareil. Vous pouvez faire votre séance.
        </p>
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
        <SessionGate
          session={selectedSession}
          suggestion={suggestion}
          week={week}
          performed={performed}
          today={today}
          resuming={resumeRecord !== null}
          healthFirst={check === 'medical' || check === 'todo'}
          position={position ? positionText(position) : null}
          canAsk={program.messagesOpen === true && consent === 'granted'}
          onStart={() => (check === 'medical' ? setDoctorOpen(true) : startSession())}
        />
      ) : null}

      <Dialog open={doctorOpen} onOpenChange={setDoctorOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Votre avis médical est attendu</DialogTitle>
            <DialogDescription>Attendez l’accord de votre médecin avant de vous entraîner. Vous l’avez déjà ? Montrez-le à Charles.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button className="h-12 w-full" onClick={() => setDoctorOpen(false)}>
              Revenir
            </Button>
            <Button
              variant="ghost"
              className="h-11 w-full"
              onClick={() => {
                setDoctorOpen(false)
                startSession()
              }}
            >
              J’ai montré l’avis à Charles, commencer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {phase === 'gate' && !resumeRecord ? (
        <>
          <CheckinPrompt today={today} />
          <InstallHint />
        </>
      ) : null}

      {phase === 'active' && movedCount > 0 ? (
        <p role="status" className="rounded-lg border border-primary/40 bg-accent px-4 py-3 text-sm">
          Votre coach a modifié cette séance depuis. Les séries déjà validées sont gardées et lui seront envoyées.
        </p>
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
                  drafts={drafts}
                  onDraft={(rowKey, slotIndex, draft) => setDrafts((prev) => ({ ...prev, [setKey(rowKey, slotIndex)]: draft }))}
                  onValidateSlot={validateSlot}
                  onClearSlot={(rowKey, slotIndex) => {
                    setSlot(rowKey, slotIndex, null)
                    dropDraft(rowKey, slotIndex)
                  }}
                  onStartChrono={startExerciseChrono}
                  chronoRunning={chronoRunning}
                  lastPerformance={(exercise) =>
                    findLastPerformance(exercise, program.lastPerformances ?? [], queuedLogs)
                  }
                />
              ) : (
                <TextPageCard page={currentPage} />
              )}
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-center gap-4">
            <Button
              variant="outline"
              className="size-11"
              aria-label="Exercice précédent"
              disabled={pageIndex === 0}
              onClick={() => goToPage(pageIndex - 1)}
            >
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
              className="size-11"
              aria-label="Exercice suivant"
              disabled={pageIndex === pages.length - 1}
              onClick={() => goToPage(pageIndex + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>

          <SessionHelp
            exercises={currentPage.type === 'exercise' ? currentPage.items.map((item) => item.row.exercise).filter(Boolean) : []}
            canNotePain={consent === 'granted'}
            messagesOpen={program.messagesOpen === true && consent === 'granted'}
            hasNext={!isLastPage}
            onPain={notePain}
            onNext={() => goToPage(pageIndex + 1)}
            onStop={handleConfirmFinish}
          />

          {isLastPage ? (
            <motion.div whileTap={hasAnyValidatedSet ? { scale: 0.98 } : undefined}>
              <Button
                size="lg"
                className="h-12 w-full"
                disabled={!hasAnyValidatedSet}
                onClick={() => setConfirmOpen(true)}
              >
                Terminer la séance
              </Button>
            </motion.div>
          ) : (
            <Button variant="ghost" className="h-11 w-full text-muted-foreground" disabled={!hasAnyValidatedSet} onClick={() => setConfirmOpen(true)}>
              Terminer plus tôt
            </Button>
          )}
          <p className="text-center text-xs text-muted-foreground">Vos séries sont enregistrées sur ce téléphone au fur et à mesure.</p>
        </>
      ) : null}

      {phase === 'summary' ? (
        <SummaryForm
          summary={summary}
          onChange={(changes) => setAnswers((prev) => ({ ...prev, ...changes }))}
          onBack={() => setPhase('active')}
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
                className="flex size-7 items-center justify-center rounded-full bg-accent text-primary"
              >
                <Flag className="size-4" />
              </motion.span>
              Terminer la séance ?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Encore un court bilan à remplir, puis vous enverrez vos résultats à votre coach.
          </p>
          {incomplete ? (
            <div role="alert" className="rounded-lg border border-primary/40 bg-accent px-3 py-2 text-sm">
              {missing > 0 ? (
                <p className="font-medium">
                  {missing > 1
                    ? `${missing} séries ne sont pas validées : elles ne seront pas envoyées à votre coach.`
                    : '1 série n’est pas validée : elle ne sera pas envoyée à votre coach.'}
                </p>
              ) : null}
              {unsaved.length > 0 ? (
                <>
                  <p className={missing > 0 ? 'mt-2' : undefined}>Chiffres ou note modifiés, pas encore validés :</p>
                  <ul className="mt-1 list-disc pl-5 font-medium">
                    {unsaved.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          ) : null}
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button className="h-11 w-full" variant={incomplete ? 'outline' : 'default'} onClick={handleConfirmFinish}>
              {incomplete ? 'Terminer quand même' : 'Continuer vers le bilan'}
            </Button>
            <Button className="h-11 w-full" variant={incomplete ? 'default' : 'outline'} onClick={backToSession}>
              Revenir à la séance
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
  const doneSets = countDoneSets(record.slots)

  return (
    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <Card className="border border-primary/40 bg-accent">
        <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-background text-primary">
              <Clock className="size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">
                {session?.label ?? 'Séance'} en cours — {formatElapsedSince(record.sessionStartAt)}
              </p>
              <p className="text-xs text-muted-foreground">
                {session ? `${doneSets} / ${totalSets} séries déjà validées${record.phase === 'summary' ? '. Bilan à envoyer.' : ''}` : 'Cette séance n’est plus dans votre programme.'}
              </p>
            </div>
          </div>
          <div className="flex gap-2 sm:shrink-0">
            {session ? (
              <Button className="h-11 flex-1 gap-1.5 sm:flex-none" onClick={onResume}>
                <Play className="size-3.5 fill-current" />
                Reprendre
              </Button>
            ) : null}
            <Button variant="outline" className="h-11 flex-1 gap-1.5 sm:flex-none" onClick={onDiscard}>
              <RotateCcw className="size-3.5" />
              {session ? 'Recommencer' : 'Effacer'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

function cnPill(active: boolean) {
  return [
    'relative min-h-11 shrink-0 rounded-lg px-4 text-sm font-medium whitespace-nowrap transition-colors',
    active ? 'text-primary-foreground' : 'border border-border/70 bg-card/60 text-muted-foreground hover:text-foreground',
  ].join(' ')
}

function cnDot(active: boolean) {
  return [
    'h-1.5 rounded-full transition-all duration-300',
    active ? 'w-4 bg-primary' : 'w-1.5 bg-muted',
  ].join(' ')
}
