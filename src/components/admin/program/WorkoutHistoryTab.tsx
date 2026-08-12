import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { fetchClientWorkoutLogs, type WorkoutLog } from '@/api/coachApi'

interface WorkoutHistoryTabProps {
  clientId: number
}

export function WorkoutHistoryTab({ clientId }: WorkoutHistoryTabProps) {
  const [logs, setLogs] = useState<WorkoutLog[]>([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)

  const load = useCallback(
    async (targetPage: number) => {
      setLoading(true)
      try {
        const data = await fetchClientWorkoutLogs(clientId, targetPage)
        setLogs(data.data)
        setPage(data.current_page)
        setLastPage(data.last_page)
      } catch {
        toast.error("Impossible de charger l'historique.")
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
  if (logs.length === 0) return <p className="text-muted-foreground">Aucune séance enregistrée.</p>

  return (
    <div className="flex flex-col gap-3">
      {logs.map((log) => (
        <div key={log.id} className="rounded-lg border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">{new Date(log.performedAt).toLocaleString('fr-FR')}</span>
            <span className="text-sm text-muted-foreground">
              {log.durationMinutes != null ? `${log.durationMinutes} min` : '—'} · {log.totalSets} séries
              {log.totalKg != null ? ` · ${log.totalKg} kg` : ''}
            </span>
          </div>
          {log.painPresent && (
            <p className="mt-1 text-sm text-destructive">Douleur signalée{log.painZone ? ` (${log.painZone})` : ''}</p>
          )}
          {log.comment && <p className="mt-1 text-sm text-muted-foreground">{log.comment}</p>}
        </div>
      ))}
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
    </div>
  )
}
