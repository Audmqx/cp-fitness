import { useEffect, useState } from 'react'
import { Trophy } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { fetchClientWorkoutLogs } from '@/api/clientApi'
import type { WorkoutLog } from '@/api/coachApi'
import { RefusedNotice } from '@/components/athlete/RefusedNotice'
import { getLastFinished } from '@/db/local'
import { useQueuedLogs } from '@/hooks/useQueuedLogs'
import { formatSet } from '@/lib/workout'
import type { QueuedLog } from '@/lib/local-data'

const RATING_LABELS: Record<number, string> = { 1: 'Difficile', 2: 'Correcte', 3: 'Bien', 4: 'Excellent' }

type LatestSession =
  | { source: 'synced'; log: WorkoutLog }
  | { source: 'queued' | 'sent'; log: QueuedLog }
  | null

export function ResumePage() {
  const [latest, setLatest] = useState<LatestSession>(null)
  const [unavailable, setUnavailable] = useState(false)
  const [loading, setLoading] = useState(true)

  // Relu à chaque envoi, pour afficher « refusé » ou « reçu » dès que le serveur répond.
  const queued = useQueuedLogs()

  useEffect(() => {
    if (!queued) return
    let cancelled = false
    async function load(queued: QueuedLog[]) {
      const sortedQueued = [...queued].sort((a, b) => (a.performedAt < b.performedAt ? 1 : -1))
      try {
        const data = await fetchClientWorkoutLogs(1)
        if (cancelled) return
        setUnavailable(false)
        const synced = data.data as WorkoutLog[]
        if (sortedQueued.length > 0 && (synced.length === 0 || sortedQueued[0].performedAt > synced[0].performedAt)) {
          setLatest({ source: 'queued', log: sortedQueued[0] })
        } else if (synced.length > 0) {
          setLatest({ source: 'synced', log: synced[0] })
        } else {
          setLatest(null)
        }
      } catch {
        if (cancelled) return
        setUnavailable(true)
        const finished = getLastFinished()
        if (sortedQueued.length > 0) setLatest({ source: 'queued', log: sortedQueued[0] })
        // Séance reçue par le serveur, mais relecture impossible : la montrer quand même.
        else if (finished) setLatest({ source: 'sent', log: finished })
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load(queued)
    return () => {
      cancelled = true
    }
  }, [queued])

  if (loading) {
    return <p className="text-sm text-muted-foreground">Chargement…</p>
  }

  if (!latest && unavailable) {
    return (
      <p className="text-sm text-muted-foreground">
        Votre résumé ne peut pas s’afficher pour le moment. Vérifiez votre réseau, puis revenez sur cette page.
      </p>
    )
  }

  if (!latest) {
    return <p className="text-sm text-muted-foreground">Terminez une séance pour voir le résumé.</p>
  }

  const { log } = latest
  const totalSets = log.totalSets
  const totalKg = log.totalKg
  const durationMinutes = log.durationMinutes
  const rating = log.rating
  const painPresent = log.painPresent
  const comment = log.comment
  const sets = log.sets

  return (
    <div className="flex flex-col gap-3 pb-4">
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-6 text-center">
          <span className="flex size-14 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary">
            <Trophy className="size-6" aria-hidden />
          </span>
          <CardTitle>Séance terminée !</CardTitle>
          {log.sessionLabel ? <p className="font-medium">{log.sessionLabel}</p> : null}
          <p className="text-sm text-muted-foreground">{new Date(log.performedAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</p>
          <div className="grid w-full grid-cols-4 gap-2">
            <StatTile value={totalSets} label={totalSets > 1 ? 'séries' : 'série'} />
            <StatTile value={totalKg ?? '—'} label="kg total" />
            <StatTile value={Object.keys(sets).length} label={Object.keys(sets).length > 1 ? 'exercices' : 'exercice'} />
            <StatTile value={durationMinutes !== null ? `${durationMinutes}m` : '—'} label="durée" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {rating !== null ? <Badge variant="secondary">{RATING_LABELS[rating] ?? rating}</Badge> : null}
            {painPresent ? <Badge variant="destructive">Douleur signalée</Badge> : null}
            {latest.source === 'queued' ? (
              <Badge variant={latest.log.refused ? 'destructive' : 'outline'}>
                {latest.log.refused ? 'Envoi refusé' : 'En attente d’envoi'}
              </Badge>
            ) : null}
          </div>
          {latest.source === 'queued' && latest.log.refused ? <RefusedNotice /> : null}
          {comment ? <p className="pt-2 text-sm text-muted-foreground">« {comment} »</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Détail exercices</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {Object.entries(sets).map(([exercise, exerciseSets]) => (
            <div key={exercise} className="border-b pb-3 last:border-b-0 last:pb-0">
              <p className="mb-2 text-sm font-semibold">{exercise}</p>
              <div className="flex flex-wrap gap-2">
                {exerciseSets.map((set, index) => (
                  <div key={index} className="rounded-md border bg-muted px-2 py-1 text-center">
                    <p className="text-[10px] text-muted-foreground">S{index + 1}</p>
                    <p className="text-sm font-semibold text-primary">{formatSet(set)}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

function StatTile({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-lg bg-muted px-2 py-3">
      <p className="text-lg font-bold text-primary">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  )
}
