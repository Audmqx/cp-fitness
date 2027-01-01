import { motion } from 'framer-motion'
import { Check, Play } from 'lucide-react'
import { AdaptAdvice } from '@/components/athlete/AdaptAdvice'
import type { ProgramSession } from '@/api/coachApi'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { sameDay, type PerformedSession, type Suggestion, type WeekRow } from '@/lib/today'
import { cn } from '@/lib/utils'
import { countTotalSets } from '@/lib/workout'

interface SessionGateProps {
  session: ProgramSession
  suggestion: Suggestion | null
  week: WeekRow[] | null
  performed: PerformedSession[]
  today: Date
  /** Une autre séance est en cours : « Reprendre » passe avant « Commencer ». */
  resuming: boolean
  /** Échanges écrits ouverts avec le coach. */
  canAsk: boolean
  /** « Semaine 3 sur 6 », si le coach a donné une date de début. */
  position: string | null
  onStart: () => void
}

const weekday = (date: Date) => date.toLocaleDateString('fr-FR', { weekday: 'long' })

function plural(count: number, word: string): string {
  return `${count} ${word}${count > 1 ? 's' : ''}`
}

function sessionSize(session: ProgramSession): string {
  const exercises = session.blocks.reduce((sum, block) => sum + (block.isText ? 0 : (block.rows ?? []).length), 0)
  return exercises > 0 ? `${plural(exercises, 'exercice')} · ${plural(countTotalSets(session), 'série')}` : ''
}

function heading(suggestion: Suggestion | null, sessionId: string, today: Date): string {
  if (suggestion?.sessionId !== sessionId || suggestion.kind === 'start') return 'Prêt à commencer ?'
  if (suggestion.kind === 'today') return 'Votre séance du jour'
  if (!suggestion.date) return 'Votre prochaine séance'
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
  return `Prochaine séance : ${sameDay(suggestion.date, tomorrow) ? 'demain' : weekday(suggestion.date)}`
}

/** Où en est la journée quand il n'y a pas (ou plus) de séance à faire aujourd'hui. */
function dayStatus({ suggestion, week, performed, today }: Pick<SessionGateProps, 'suggestion' | 'week' | 'performed' | 'today'>): string {
  if (performed.some((item) => sameDay(new Date(item.performedAt), today))) return 'Séance faite aujourd’hui, bravo.'
  if (suggestion?.kind === 'today' || !week) return ''
  const rows = week.filter((row) => sameDay(row.date, today))
  const early = rows.find((row) => row.doneAt)
  if (early?.doneAt) return `Séance prévue aujourd’hui déjà faite ${weekday(early.doneAt)}.`
  const planned = rows.map((row) => row.text)
  return planned.length > 0 ? `Prévu aujourd’hui : ${planned.join(', ')}` : 'Pas de séance prévue aujourd’hui.'
}

export function SessionGate({ session, suggestion, week, performed, today, resuming, canAsk, position, onStart }: SessionGateProps) {
  const status = dayStatus({ suggestion, week, performed, today })
  // Jour sans séance à faire : on peut s'avancer, sans y être poussé.
  const secondary = resuming || (status !== '' && suggestion?.sessionId === session.id)
  const details = [session.subtitle?.trim(), sessionSize(session)].filter(Boolean).join(' · ')

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col gap-3"
    >
      {position ? <p className="text-sm text-muted-foreground">{position}</p> : null}
      {status ? <p className="text-sm">{status}</p> : null}
      <Card className="relative overflow-hidden border border-primary/30 bg-gradient-to-br from-primary/15 via-card to-card">
        <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-primary/25 blur-3xl" />
        <CardContent className="relative flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 break-words">
            <p className="text-sm font-medium text-muted-foreground">{heading(suggestion, session.id, today)}</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">{session.label}</p>
            {details ? <p className="mt-1 text-sm text-muted-foreground">{details}</p> : null}
          </div>
          <motion.div whileTap={{ scale: 0.93 }}>
            <Button
              size="lg"
              variant={secondary ? 'outline' : 'default'}
              className={cn('h-12 w-full gap-2 px-4 sm:w-auto', !secondary && 'shadow-[0_10px_30px_-12px_var(--primary)]')}
              onClick={onStart}
            >
              <Play className="size-4 fill-current" />
              Commencer
            </Button>
          </motion.div>
        </CardContent>
      </Card>
      <AdaptAdvice canAsk={canAsk} />
      {week ? <WeekCard week={week} today={today} /> : null}
    </motion.div>
  )
}

function WeekCard({ week, today }: { week: WeekRow[]; today: Date }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Votre semaine</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y divide-border/70">
          {week.map((row, index) => {
            const isToday = sameDay(row.date, today)
            return (
              <li key={index} aria-current={isToday ? 'date' : undefined} className="flex items-center gap-3 py-2">
                <span className={cn('w-20 shrink-0', isToday ? 'font-medium text-primary' : 'text-muted-foreground')}>
                  <span className="block first-letter:uppercase">{isToday ? 'Aujourd’hui' : weekday(row.date)}</span>
                </span>
                <span className={cn('min-w-0 flex-1 break-words', row.date < today && !isToday && !row.doneAt && 'text-muted-foreground')}>
                  {row.text}
                </span>
                {row.doneAt ? (
                  <span className="flex shrink-0 items-center gap-1 text-primary">
                    <Check className="size-4" aria-hidden />
                    {sameDay(row.doneAt, row.date) ? 'Faite' : `Faite ${weekday(row.doneAt)}`}
                  </span>
                ) : row.date < today && !isToday ? (
                  <span className="shrink-0 text-muted-foreground">Passée</span>
                ) : null}
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
