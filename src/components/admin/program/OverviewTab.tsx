import { useEffect, useState } from 'react'
import { Check, ChevronRight, Circle } from 'lucide-react'
import { fetchClientWorkoutLogs, type HealthCheckUpdate, type ClientProfile, type ProgramData, type WorkoutLog } from '@/api/coachApi'
import { HealthCheckNote } from '@/components/admin/program/HealthCheckNote'
import { LimitsNote } from '@/components/admin/program/LimitsNote'
import { TodoList } from '@/components/admin/TodoList'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useToday } from '@/hooks/useToday'
import { hasEnded } from '@/lib/coaching-end'
import { programLimits } from '@/lib/limits'
import { photoDate } from '@/lib/photos'
import { positionText, programPosition } from '@/lib/program-weeks'
import { filledDays } from '@/lib/schedule'
import { currentWeek } from '@/lib/today'
import { RATING_LABELS } from '@/lib/workout'

interface OverviewTabProps {
  client: ClientProfile
  program: ProgramData
  /** Ce que voit le client : sa semaine se lit là, pas dans un brouillon. */
  shownProgram: ProgramData
  minor: boolean
  onOpen: (tab: string) => void
  onSaveClient: (payload: HealthCheckUpdate, message?: string) => Promise<unknown>
}

/** La fiche en une page : ce qui attend, où en est le client, ce qu'il faut respecter. */
export function OverviewTab({ client, program, shownProgram, minor, onOpen, onSaveClient }: OverviewTabProps) {
  const today = useToday()
  const [logs, setLogs] = useState<WorkoutLog[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let stopped = false
    fetchClientWorkoutLogs(client.id).then(
      ({ data }) => !stopped && setLogs(data),
      () => !stopped && setFailed(true),
    )
    return () => {
      stopped = true
    }
  }, [client.id])

  const healthAllowed = client.healthConsent.status === 'granted'
  const steps = [
    { done: client.status === 'active', text: 'Accès créé par le client', tab: null },
    { done: client.healthConsent.status !== 'pending', text: 'Réponse du client sur ses données de santé', tab: null },
    ...(client.healthConsent.check ? [{ done: client.healthConsent.check !== 'todo', text: 'Questionnaire de santé rempli par le client', tab: null }] : []),
    { done: (program.objectives.primary ?? '').trim() !== '', text: 'Noter son objectif', tab: 'profile' },
    { done: shownProgram.sessions.length > 0, text: 'Publier ses séances', tab: 'sessions' },
    { done: filledDays(shownProgram.weeklySchedule).length > 0, text: 'Remplir son planning', tab: 'schedule' },
    { done: Boolean(shownProgram.startDate), text: 'Choisir la date de début', tab: 'phases' },
  ]
  const ready = steps.every((step) => step.done)
  const position = programPosition(shownProgram.startDate, shownProgram.phases, today)
  const prepared = programPosition(program.startDate, program.phases, today) !== null
  const week = logs ? currentWeek(shownProgram.weeklySchedule, shownProgram.sessions, logs, today) : null
  const planned = week?.filter((row) => row.sessionId) ?? []
  const limits = programLimits(program, healthAllowed, minor)

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <TodoList clientId={client.id} />

        {ready ? null : (
          <Card>
            <CardHeader>
              <CardTitle>À compléter</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col">
                {steps.map(({ done, text, tab }) => (
                  <li key={text} className="flex min-h-11 items-center gap-3 text-sm">
                    {done ? <Check className="size-4 shrink-0 text-primary" aria-label="Fait" /> : <Circle className="size-4 shrink-0 text-muted-foreground" aria-label="À faire" />}
                    {!done && tab ? (
                      <Button variant="link" className="h-11 px-0" onClick={() => onOpen(tab)}>
                        {text}
                        <ChevronRight />
                      </Button>
                    ) : (
                      <span className={done ? 'text-muted-foreground' : undefined}>{text}</span>
                    )}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {minor || hasEnded(client.coachingEndedOn, today) ? null : <HealthCheckNote consent={client.healthConsent} ageKnown={client.age !== null} onSave={onSaveClient} />}

        {limits.length > 0 ? <LimitsNote limits={limits} /> : null}
      </div>

      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Où il en est</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {program.objectives.primary ? <p>Objectif : {program.objectives.primary}</p> : null}
            <p>{position ? positionText(position) : prepared ? 'Date de début pas encore publiée.' : 'Semaine en cours inconnue : ajoutez la date de début et la durée des phases.'}</p>
            {planned.length > 0 ? (
              <p>
                Cette semaine : {planned.filter((row) => row.doneAt).length} sur {planned.length} {planned.length > 1 ? 'séances prévues faites' : 'séance prévue faite'}
              </p>
            ) : null}
            {client.lastPhotoOn ? (
              <Button variant="link" className="h-11 self-start px-0" onClick={() => onOpen('photos')}>
                Dernière photo : {photoDate(client.lastPhotoOn)}
                <ChevronRight />
              </Button>
            ) : null}
            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant="outline" className="h-11" onClick={() => onOpen('sessions')}>
                Modifier ses séances
              </Button>
              {minor ? null : (
                <Button variant="outline" className="h-11" onClick={() => onOpen('messages')}>
                  Lui écrire
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dernières séances</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {failed ? <p className="text-muted-foreground">Elles n’ont pas pu se charger. Rechargez la page.</p> : null}
            {logs?.length === 0 ? <p className="text-muted-foreground">Aucune séance enregistrée.</p> : null}
            {logs?.slice(0, 4).map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b pb-2 last:border-b-0">
                <span>
                  <span className="font-medium">{log.sessionLabel ?? 'Séance'}</span>, {new Date(log.performedAt).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}
                </span>
                <span className="flex flex-wrap gap-1">
                  {log.rating ? <Badge variant="secondary">{RATING_LABELS[log.rating] ?? log.rating}</Badge> : null}
                  {healthAllowed && log.painPresent ? <Badge variant="destructive">Gêne{log.painZone ? ` : ${log.painZone}` : ''}</Badge> : null}
                </span>
              </div>
            ))}
            {logs?.length ? (
              <Button variant="link" className="h-11 self-start px-0" onClick={() => onOpen('history')}>
                Voir tout l’historique
              </Button>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
