import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { fetchClientProgram } from '@/api/clientApi'
import type { ClientProgramView, WorkoutLogEntry } from '@/api/clientApi'
import type { ProgramSession } from '@/api/coachApi'
import { getCachedProgram, queueWorkoutLog, setCachedProgram } from '@/db/local'
import { useOfflineSync } from '@/hooks/useOfflineSync'

type SetEntry = { load: string; reps: string; note: string }
type PendingInput = { load: string; reps: string }

export function SessionPage() {
  const { syncNow } = useOfflineSync()
  const [program, setProgram] = useState<ClientProgramView | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null)
  const [sessionSets, setSessionSets] = useState<Record<string, SetEntry[]>>({})
  const [inputs, setInputs] = useState<Record<string, PendingInput>>({})
  const sessionStartRef = useRef<number | null>(null)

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
          toast.error('Impossible de charger le programme, r\u00e9essaie en ligne')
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

  function handleSelectSession(sessionId: string) {
    setSelectedSessionId(sessionId)
    setSessionSets({})
    setInputs({})
    sessionStartRef.current = null
  }

  function handleValidateSet(exercise: string) {
    const current = inputs[exercise] ?? { load: '', reps: '' }
    if (!current.load.trim() || !current.reps.trim()) {
      toast.error('Renseigne la charge et les r\u00e9p\u00e9titions')
      return
    }
    if (sessionStartRef.current === null) {
      sessionStartRef.current = Date.now()
    }
    setSessionSets((prev) => ({
      ...prev,
      [exercise]: [...(prev[exercise] ?? []), { load: current.load, reps: current.reps, note: '' }],
    }))
    setInputs((prev) => ({ ...prev, [exercise]: { load: '', reps: '' } }))
  }

  async function handleFinishSession() {
    const totalSets = Object.values(sessionSets).reduce((sum, arr) => sum + arr.length, 0)
    if (totalSets === 0) return

    let kgSum = 0
    let hasValidKg = false
    for (const arr of Object.values(sessionSets)) {
      for (const set of arr) {
        const load = Number(set.load)
        const reps = Number(set.reps)
        if (set.load.trim() !== '' && set.reps.trim() !== '' && !Number.isNaN(load) && !Number.isNaN(reps)) {
          kgSum += load * reps
          hasValidKg = true
        }
      }
    }

    const durationMinutes =
      sessionStartRef.current !== null ? Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 60000)) : null

    const entry: WorkoutLogEntry = {
      clientUuid: crypto.randomUUID(),
      performedAt: new Date().toISOString(),
      durationMinutes,
      sets: sessionSets,
      totalSets,
      totalKg: hasValidKg ? kgSum : null,
      rating: null,
      painPresent: false,
      painZone: null,
      comment: null,
    }

    await queueWorkoutLog(entry)
    void syncNow()
    setSessionSets({})
    sessionStartRef.current = null
    toast.success(
      navigator.onLine ? 'S\u00e9ance enregistr\u00e9e' : 'S\u00e9ance enregistr\u00e9e, sera synchronis\u00e9e d\u00e8s le retour en ligne',
    )
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Chargement du programme…</p>
  }

  if (!program || program.sessions.length === 0) {
    return <p className="text-sm text-muted-foreground">Aucun programme disponible pour le moment.</p>
  }

  const selectedSession: ProgramSession =
    program.sessions.find((session) => session.id === selectedSessionId) ?? program.sessions[0]
  const hasValidatedSets = Object.values(sessionSets).some((arr) => arr.length > 0)

  return (
    <div className="flex flex-col gap-4 pb-4">
      {program.sessions.length > 1 ? (
        <Select value={selectedSession.id} onValueChange={handleSelectSession}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Choisir une séance" />
          </SelectTrigger>
          <SelectContent>
            {program.sessions.map((session) => (
              <SelectItem key={session.id} value={session.id}>
                {session.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <div>
          <h1 className="text-lg font-semibold">{selectedSession.label}</h1>
          {selectedSession.subtitle ? <p className="text-sm text-muted-foreground">{selectedSession.subtitle}</p> : null}
        </div>
      )}

      {selectedSession.blocks.map((block, blockIndex) => (
        <Card key={`${selectedSession.id}-${blockIndex}`}>
          {block.title ? (
            <CardHeader>
              <CardTitle>{block.title}</CardTitle>
            </CardHeader>
          ) : null}
          <CardContent className="flex flex-col gap-3">
            {block.isText ? (
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {(block.lines ?? []).map((line, lineIndex) => (
                  <li key={lineIndex}>{line}</li>
                ))}
              </ul>
            ) : (
              (block.rows ?? []).map((row, rowIndex) => {
                const validated = sessionSets[row.exercise] ?? []
                const current = inputs[row.exercise] ?? { load: '', reps: '' }
                return (
                  <Card key={`${row.exercise}-${rowIndex}`} className="bg-muted/30">
                    <CardHeader>
                      <CardTitle className="text-base">{row.exercise}</CardTitle>
                      <CardDescription>
                        {[row.sets && `${row.sets} s\u00e9ries`, row.reps && `${row.reps} reps`, row.rir && `RIR ${row.rir}`, row.rest && `repos ${row.rest}`]
                          .filter(Boolean)
                          .join(' \u00b7 ')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                      {validated.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {validated.map((set, setIndex) => (
                            <Badge key={setIndex} variant="secondary">
                              {set.load}kg x{set.reps}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                      <div className="flex items-end gap-2">
                        <div className="flex flex-col gap-1">
                          <Label htmlFor={`load-${selectedSession.id}-${blockIndex}-${rowIndex}`}>Charge</Label>
                          <Input
                            id={`load-${selectedSession.id}-${blockIndex}-${rowIndex}`}
                            className="w-20"
                            value={current.load}
                            onChange={(event) =>
                              setInputs((prev) => ({
                                ...prev,
                                [row.exercise]: { ...current, load: event.target.value },
                              }))
                            }
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label htmlFor={`reps-${selectedSession.id}-${blockIndex}-${rowIndex}`}>Reps</Label>
                          <Input
                            id={`reps-${selectedSession.id}-${blockIndex}-${rowIndex}`}
                            className="w-20"
                            value={current.reps}
                            onChange={(event) =>
                              setInputs((prev) => ({
                                ...prev,
                                [row.exercise]: { ...current, reps: event.target.value },
                              }))
                            }
                          />
                        </div>
                        <Button type="button" onClick={() => handleValidateSet(row.exercise)}>
                          Valider la série
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })
            )}
          </CardContent>
        </Card>
      ))}

      <Button size="lg" disabled={!hasValidatedSets} onClick={() => void handleFinishSession()}>
        Terminer la séance
      </Button>
    </div>
  )
}
