import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, Check, Clock, HeartPulse, MessageCircleQuestion } from 'lucide-react'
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
  silent: { label: 'Aucune séance depuis plus de 7 jours', Icon: Clock },
} as const

const keyOf = (item: TodoItem) => `${item.type}-${item.messageId ?? ''}-${item.logId ?? ''}-${item.clientId}`

function linkOf(item: TodoItem): string {
  return `/admin/clients/${item.clientId}?onglet=${item.canReply ? 'messages' : 'history'}`
}

/** Ce qui attend une réponse du coach, le plus important d'abord. */
export function TodoList() {
  const [items, setItems] = useState<TodoItem[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    try {
      setItems(await fetchTodo())
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [])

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
      <h1 id="todo-title" className="text-xl font-semibold">
        À faire{items?.length ? ` (${items.length})` : ''}
      </h1>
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
            const details = [...answers, item.exercise, item.text].filter(Boolean).join(' · ')
            return (
              <li key={keyOf(item)} className="flex items-center gap-2 pr-2">
                <Link to={linkOf(item)} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-3 py-2 text-sm">
                  <Icon className={cn('size-5 shrink-0', item.type === 'discomfort' ? 'text-destructive' : 'text-primary')} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{item.clientName}</span>
                    <span className="block text-muted-foreground">
                      {label}, {item.type === 'silent' ? 'dernier signe le' : 'le'} {new Date(item.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
                    </span>
                    {details ? <span className="line-clamp-2 break-words">{details}</span> : null}
                  </span>
                </Link>
                {item.type === 'silent' ? null : (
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
