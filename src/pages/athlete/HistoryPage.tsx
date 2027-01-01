import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { WorkoutSetsDetail } from '@/components/WorkoutSetsDetail'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { fetchClientWorkoutLogs } from '@/api/clientApi'
import type { WorkoutLog } from '@/api/coachApi'
import { RefusedNotice } from '@/components/athlete/RefusedNotice'
import { useQueuedLogs } from '@/hooks/useQueuedLogs'

export function HistoryPage() {
  const [logs, setLogs] = useState<WorkoutLog[]>([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const queue = useQueuedLogs()
  const queuedLogs = queue ?? []
  const queueSize = queue?.length
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    // Une séance qui quitte la file d'attente vient d'arriver sur le serveur : relire la liste.
    if (queueSize === undefined) return
    let cancelled = false
    async function load() {
      try {
        const data = await fetchClientWorkoutLogs(page)
        if (!cancelled) {
          setLogs(data.data as WorkoutLog[])
          setUnavailable(false)
          setLastPage(data.last_page)
        }
      } catch {
        if (!cancelled) {
          setLogs([])
          setUnavailable(true)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [page, queueSize])

  return (
    <div className="flex flex-col gap-4 pb-4">
      {queuedLogs.length > 0 ? (
        <div className="flex flex-col gap-2">
          {queuedLogs.map((entry) => (
            <Card key={entry.clientUuid}>
              <CardContent className="flex items-center justify-between py-3">
                <div className="text-sm">
                  {entry.sessionLabel ? <p className="font-medium">{entry.sessionLabel}</p> : null}
                  <p className={entry.sessionLabel ? 'text-muted-foreground' : 'font-medium'}>
                    {new Date(entry.performedAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                  <p className="text-muted-foreground">
                    {entry.totalSets} série{entry.totalSets > 1 ? 's' : ''}{entry.totalKg !== null ? ` · ${entry.totalKg}kg` : ''}
                    {entry.durationMinutes !== null ? ` \u00b7 ${entry.durationMinutes} min` : ''}
                  </p>
                </div>
                <Badge variant={entry.refused ? 'destructive' : 'outline'}>{entry.refused ? 'Envoi refusé' : 'En attente d’envoi'}</Badge>
              </CardContent>
            </Card>
          ))}
          {queuedLogs.some((entry) => entry.refused) ? <RefusedNotice /> : null}
        </div>
      ) : null}

      {logs.length + queuedLogs.length > 0 ? (
        <Link to="/entrainement/resume" className="flex min-h-11 w-fit items-center text-sm text-primary underline underline-offset-4">
          Voir le résumé de ma dernière séance
        </Link>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : unavailable ? (
        <p className="text-sm text-muted-foreground">
          Vos anciennes séances ne peuvent pas s’afficher pour le moment. Vérifiez votre réseau, puis revenez sur cette page.
        </p>
      ) : logs.length === 0 && queuedLogs.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune séance enregistrée.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {logs.map((log) => (
            <Card key={log.id}>
              <CardContent className="py-3 text-sm">
                {log.sessionLabel ? <p className="font-medium">{log.sessionLabel}</p> : null}
                <p className={log.sessionLabel ? 'text-muted-foreground' : 'font-medium'}>
                  {new Date(log.performedAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
                <p className="text-muted-foreground">
                  {log.durationMinutes !== null ? `${log.durationMinutes} min \u00b7 ` : ''}
                  {log.totalSets} série{log.totalSets > 1 ? 's' : ''}
                  {log.totalKg !== null ? ` \u00b7 ${log.totalKg}kg` : ''}
                </p>
                <WorkoutSetsDetail sets={log.sets} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {lastPage > 1 ? (
        <div className="flex items-center justify-between">
          <Button className="h-11" variant="outline" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
            Précédent
          </Button>
          <span className="text-sm text-muted-foreground">
            {page} / {lastPage}
          </span>
          <Button className="h-11" variant="outline" disabled={page >= lastPage} onClick={() => setPage((current) => current + 1)}>
            Suivant
          </Button>
        </div>
      ) : null}
    </div>
  )
}
