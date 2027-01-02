import { useCallback, useEffect, useState } from 'react'
import { LoadError } from '@/components/LoadError'
import { WorkoutSetsDetail } from '@/components/WorkoutSetsDetail'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { RATING_LABELS } from '@/lib/workout'
import { fetchClientWorkoutLogs, type ClientProfile, type ProgramData, type WorkoutLog } from '@/api/coachApi'
import { WeeklyNotes } from '@/components/admin/program/WeeklyNotes'
import { WeeksFromSessions } from '@/components/admin/program/WeeksFromSessions'

interface WorkoutHistoryTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

/** Ses semaines en un coup d'œil, chaque séance en détail, et les notes du coach. */
export function WorkoutHistoryTab({ client, program, onChange }: WorkoutHistoryTabProps) {
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h3 className="font-semibold">Semaine par semaine</h3>
        <WeeksFromSessions clientId={client.id} healthAllowed={client.healthConsent.status === 'granted'} />
      </section>
      <WeeklyNotes client={client} program={program} onChange={onChange} />
      <section className="flex flex-col gap-2">
        <h3 className="font-semibold">Ses séances</h3>
        <WorkoutLogs clientId={client.id} />
      </section>
    </div>
  )
}

function WorkoutLogs({ clientId }: { clientId: number }) {
  const [logs, setLogs] = useState<WorkoutLog[]>([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState<number | null>(null)

  const load = useCallback(
    async (targetPage: number) => {
      setLoading(true)
      setFailed(null)
      try {
        const data = await fetchClientWorkoutLogs(clientId, targetPage)
        setLogs(data.data)
        setPage(data.current_page)
        setLastPage(data.last_page)
      } catch {
        setFailed(targetPage)
      } finally {
        setLoading(false)
      }
    },
    [clientId],
  )

  useEffect(() => {
    load(1)
  }, [load])

  if (loading) return <p className="text-muted-foreground">Chargement...</p>
  if (failed !== null) return <LoadError message="L’historique n’a pas pu se charger." onRetry={() => void load(failed)} />
  if (logs.length === 0) return <p className="text-muted-foreground">Aucune séance enregistrée.</p>

  return (
    <div className="flex flex-col gap-3">
      {logs.map((log, index) => (
        <div key={log.id} className="rounded-lg border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">
              {log.sessionLabel ? `${log.sessionLabel} · ` : ''}
              {new Date(log.performedAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}
            </span>
            <span className="text-sm text-muted-foreground">
              {log.durationMinutes != null ? `${log.durationMinutes} min` : '—'} · {log.totalSets} {log.totalSets > 1 ? 'séries' : 'série'}
              {log.totalKg != null ? ` · ${log.totalKg} kg` : ''}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {log.rating !== null ? <Badge variant="secondary">{RATING_LABELS[log.rating] ?? log.rating}</Badge> : null}
            {log.painPresent ? (
              <Badge variant="destructive">Gêne{log.painZone ? ` : ${log.painZone}` : ''}</Badge>
            ) : log.painPresent === null ? (
              <span className="text-sm text-muted-foreground">Gêne : pas de réponse</span>
            ) : null}
          </div>
          {log.comment && <p className="mt-1 text-sm text-muted-foreground">{log.comment}</p>}
          <WorkoutSetsDetail sets={log.sets} planned={log.planned} open={index === 0} />
        </div>
      ))}
      {lastPage > 1 ? (
      <div className="flex items-center justify-between pt-2">
        <Button variant="outline" size="sm" onClick={() => load(page - 1)} disabled={page <= 1}>
          Précédent
        </Button>
        <span className="text-sm text-muted-foreground">
          Page {page} / {lastPage}
        </span>
        <Button variant="outline" size="sm" onClick={() => load(page + 1)} disabled={page >= lastPage}>
          Suivant
        </Button>
      </div>
      ) : null}
    </div>
  )
}
