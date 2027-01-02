import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, Check, Clock, Flag, HeartPulse, MessageCircleQuestion, Stethoscope, UserRoundX } from 'lucide-react'
import { toast } from 'sonner'
import { fetchTodo, markMessagesRead, markPainHandled } from '@/api/coachApi'
import { LoadError } from '@/components/LoadError'
import { Button } from '@/components/ui/button'
import { messageDetails, type TodoItem } from '@/lib/messages'
import { cn } from '@/lib/utils'

const REFRESH_MS = 120_000

const KINDS = {
  discomfort: { label: 'Gêne ou douleur', Icon: HeartPulse },
  question: { label: 'Question', Icon: MessageCircleQuestion },
  checkin: { label: 'Point de la semaine', Icon: CalendarCheck },
  ending: { label: 'Programme à renouveler', Icon: Flag },
  medical: { label: 'Avis médical à voir', Icon: Stethoscope },
  forgotten: { label: 'Encore en accompagnement ?', Icon: UserRoundX },
  silent: { label: 'Aucune séance depuis plus de 7 jours', Icon: Clock },
} as const

const keyOf = (item: TodoItem) => `${item.type}-${item.messageId ?? ''}-${item.logId ?? ''}-${item.clientId}`

function linkOf(item: TodoItem): string {
  const tab = item.type === 'forgotten' || item.type === 'medical' ? 'overview' : item.type === 'ending' ? 'phases' : item.canReply ? 'messages' : 'history'
  return `/admin/clients/${item.clientId}?onglet=${tab}`
}

const LONG_SILENCE_MS = 30 * 86_400_000

/** Sans date de fin, les données du client ne s'effacent jamais : le rappeler quand plus rien ne se passe. */
function endHint(item: TodoItem): string {
  const forgotten = item.type === 'forgotten' || (item.type === 'silent' && Date.now() - Date.parse(item.date) > LONG_SILENCE_MS)
  return forgotten ? 'S’il ne continue pas : bouton « … » ou « Autres » de sa fiche, puis « Fin d’accompagnement »' : ''
}

/** Ce qui attend une réponse du coach, le plus important d'abord. Avec `clientId` : pour ce client seulement. */
export function TodoList({ clientId }: { clientId?: number }) {
  const [items, setItems] = useState<TodoItem[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    try {
      const all = await fetchTodo()
      setItems(clientId === undefined ? all : all.filter((item) => item.clientId === clientId))
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [clientId])

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => {
      if (!document.hidden) void load()
    }, REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [load])

  async function handleDone(item: TodoItem) {
    try {
      if (item.logId) await markPainHandled(item.logId)
      else if (item.messageId) await markMessagesRead(item.clientId, [item.messageId])
      setItems((current) => current?.filter((other) => keyOf(other) !== keyOf(item)) ?? null)
    } catch {
      toast.error('Non enregistré. Réessayez.')
    }
  }

  return (
    <section aria-labelledby="todo-title" className="flex flex-col gap-2">
      <h2 id="todo-title" className={clientId === undefined ? 'titre text-xl' : 'font-semibold'}>
        À faire{items?.length ? ` (${items.length})` : ''}
      </h2>
      {failed ? <LoadError message="La liste n’a pas pu se charger." onRetry={() => void load()} /> : null}
      {items === null ? (
        failed ? null : <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Rien en attente.</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {items.map((item) => {
            const { label, Icon } = KINDS[item.type]
            const answers = item.data?.energy ? messageDetails({ kind: 'checkin', data: item.data }) : [item.zone]
            const details = [...answers, item.exercise, item.text, endHint(item)].filter(Boolean).join(' · ')
            return (
              <li key={keyOf(item)} className="flex items-center gap-2 pr-2">
                <Link to={linkOf(item)} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-3 py-2 text-sm">
                  <Icon className={cn('size-5 shrink-0', item.type === 'discomfort' ? 'text-destructive' : 'text-primary')} aria-hidden />
                  <span className="min-w-0 flex-1">
                    {clientId === undefined ? <span className="block font-medium">{item.clientName}</span> : null}
                    <span className="block text-muted-foreground">
                      {label}, {item.type === 'silent' ? 'dernier signe le' : item.type === 'ending' ? 'fin le' : item.type === 'forgotten' ? 'dernier signe le' : item.type === 'medical' ? 'questionnaire du' : 'le'} {new Date(item.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
                    </span>
                    {details ? <span className="line-clamp-3 break-words">{details}</span> : null}
                  </span>
                </Link>
                {['silent', 'ending', 'forgotten', 'medical'].includes(item.type) ? null : (
                  <Button variant="outline" className="h-11 shrink-0 gap-1" aria-label={`Marquer comme fait : ${label}, ${item.clientName}`} onClick={() => void handleDone(item)}>
                    <Check className="size-4" aria-hidden />
                    Fait
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
