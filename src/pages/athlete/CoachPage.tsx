import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, Check, ChevronRight, HeartPulse, Send } from 'lucide-react'
import { CheckinDialog } from '@/components/athlete/CheckinDialog'
import { DiscomfortDialog } from '@/components/athlete/DiscomfortDialog'
import { postMessage } from '@/components/athlete/send-message'
import { LoadError } from '@/components/LoadError'
import { MessageItem } from '@/components/MessageItem'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { getCachedProgram } from '@/db/local'
import type { QueuedMessage } from '@/db/messages'
import { useDraft } from '@/hooks/useDraft'
import { useQueuedMessages } from '@/hooks/useQueuedMessages'
import { latestExchangeFirst, type ClosedReason } from '@/lib/messages'
import { useHealthConsent } from '@/stores/useHealthConsent'
import { useMessages } from '@/stores/useMessages'

const REFRESH_MS = 60_000

/** Questions, gênes et point de la semaine ; les réponses du coach arrivent ici. */
export function CoachPage() {
  const { thread, failed, load, markRead } = useMessages()
  const queued = useQueuedMessages()
  const [text, setText, clearText] = useDraft('question', '')
  const consent = useHealthConsent((state) => state.consent?.status)
  // Sans réseau : ce que disait le programme gardé sur l'appareil.
  const [openOffline, setOpenOffline] = useState(false)
  const [sending, setSending] = useState(false)
  const [dialog, setDialog] = useState<'checkin' | 'discomfort' | null>(null)

  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) void load()
    }
    refresh()
    const timer = window.setInterval(refresh, REFRESH_MS)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [load])

  useEffect(() => {
    if (!document.hidden) void markRead()
  }, [thread, markRead])

  useEffect(() => {
    if (failed) void getCachedProgram().then((program) => setOpenOffline(program?.messagesOpen === true), () => undefined)
  }, [failed])

  async function handleSend() {
    setSending(true)
    const kept = await postMessage({ kind: 'question', body: text.trim() }, 'Message envoyé.')
    setSending(false)
    if (!kept) return
    clearText()
  }

  if (!thread && !failed && consent === 'granted') return <p className="text-sm text-muted-foreground">Chargement…</p>

  const waiting = queued.filter((message) => !thread?.messages.some((item) => item.clientUuid === message.clientUuid))
  const closed = thread?.closed ?? (consent === 'granted' ? null : 'consent')
  const refused = waiting.filter((message) => message.refused)
  const checkinDone = thread?.checkinDone || waiting.some((message) => message.kind === 'checkin' && !message.refused)

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 pb-4">
      <h1 className="titre text-xl">Mon coach</h1>
      {closed ? (
        <>
          <Closed reason={closed} />
          {refused.length > 0 ? <ul className="flex flex-col gap-3" aria-label="Messages non envoyés">{refused.map(waitingItem)}</ul> : null}
        </>
      ) : !thread && !openOffline ? (
        <LoadError message="Vos échanges n’ont pas pu se charger." onRetry={() => void load()} />
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            {checkinDone ? (
              <p className="flex min-h-14 items-center gap-3 rounded-xl border border-border/70 px-4 text-sm text-muted-foreground">
                <Check className="size-5 text-primary" aria-hidden />
                Point de la semaine fait
              </p>
            ) : (
              <Action Icon={CalendarCheck} title="Point de la semaine" text="3 questions rapides" onClick={() => setDialog('checkin')} />
            )}
            <Action Icon={HeartPulse} title="Signaler une gêne" text="Votre coach le lira et adaptera si besoin" onClick={() => setDialog('discomfort')} />
          </div>

          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              void handleSend()
            }}
          >
            <label htmlFor="coach-question" className="text-sm font-medium">
              Une question pour Charles ?
            </label>
            <Textarea
              id="coach-question"
              maxLength={2000}
              disabled={sending}
              placeholder="Un exercice, un changement de planning, un conseil…"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <Button type="submit" className="h-11 gap-2 self-end" disabled={sending || !text.trim()}>
              <Send className="size-4" aria-hidden />
              {sending ? 'Envoi…' : 'Envoyer'}
            </Button>
            <p className="text-xs text-muted-foreground">Ce n’est pas une messagerie en direct : la réponse arrivera ici.</p>
          </form>

          {failed ? <LoadError message="Vos échanges n’ont pas pu se charger." onRetry={() => void load()} /> : null}

          {/* L’échange le plus récent en haut ; chaque réponse sous sa question. */}
          <ul className="flex flex-col gap-3" aria-label="Échanges avec votre coach">
            {[...waiting].reverse().map(waitingItem)}
            {latestExchangeFirst(thread?.messages ?? []).map((message) => (
              <MessageItem key={message.id} mine={!message.fromCoach} author="Charles" date={message.createdAt} message={message} />
            ))}
          </ul>
          {thread && thread.messages.length + waiting.length === 0 ? (
            <p className="text-sm text-muted-foreground">Vos messages et les réponses de Charles s’afficheront ici.</p>
          ) : null}
        </>
      )}

      {dialog === 'checkin' ? <CheckinDialog onClose={() => setDialog(null)} /> : null}
      {dialog === 'discomfort' ? <DiscomfortDialog onClose={() => setDialog(null)} /> : null}
    </div>
  )
}

function waitingItem(message: QueuedMessage) {
  return (
    <MessageItem
      key={message.clientUuid}
      mine
      author=""
      date={message.writtenAt}
      message={{ kind: message.kind, exercise: message.exercise ?? null, body: message.body ?? null, data: message.data ?? null }}
      note={message.refused ? 'non reçu, prévenez votre coach autrement' : 'sur ce téléphone, partira avec le réseau'}
    />
  )
}

interface ActionProps {
  Icon: typeof Check
  title: string
  text: string
  onClick: () => void
}

function Action({ Icon, title, text, onClick }: ActionProps) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-14 items-center gap-3 rounded-xl border border-primary/40 bg-accent px-4 py-2 text-left text-sm">
      <Icon className="size-5 shrink-0 text-primary" aria-hidden />
      <span className="flex-1">
        <span className="block font-medium">{title}</span>
        <span className="block text-muted-foreground">{text}</span>
      </span>
      <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
    </button>
  )
}

function Closed({ reason }: { reason: ClosedReason }) {
  const email = (
    <a href="mailto:contact@cp-coaching.fr" className="text-primary underline underline-offset-4">
      contact@cp-coaching.fr
    </a>
  )
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border/70 px-4 py-3 text-sm">
      {reason === 'consent' ? (
        <>
          <p>
            Vos messages peuvent parler de votre santé. Pour écrire à Charles ici, donnez d’abord votre accord dans{' '}
            <Link to="/entrainement/sante" className="text-primary underline underline-offset-4">
              Mes données de santé
            </Link>
            .
          </p>
          <p className="text-muted-foreground">Sans cet accord, vous pouvez toujours lui écrire à {email}, sans parler de votre santé.</p>
        </>
      ) : reason === 'ended' ? (
        <p>Votre accompagnement est terminé. Pour reprendre ou poser une question à Charles : {email}.</p>
      ) : reason === 'minor' ? (
        <p>Pour une question, parlez-en à Charles pendant la séance ou demandez à un parent de lui écrire : {email}.</p>
      ) : (
        <p>Les échanges dans l’application ne font pas partie de votre formule. Pour joindre Charles : {email}.</p>
      )}
    </div>
  )
}
