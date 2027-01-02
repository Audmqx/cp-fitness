import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { fetchThread, markMessagesRead, sendReply, type ClientProfile, type CoachThread } from '@/api/coachApi'
import { LoadError } from '@/components/LoadError'
import { MessageItem } from '@/components/MessageItem'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import { latestExchangeFirst } from '@/lib/messages'

const REFRESH_MS = 60_000

interface MessagesTabProps {
  client: ClientProfile
  onDirtyChange: (dirty: boolean) => void
  onSaveClient: (payload: Partial<ClientProfile>) => Promise<unknown>
}

/** Questions, gênes et points de la semaine du client, avec les réponses du coach. */
export function MessagesTab({ client, onDirtyChange, onSaveClient }: MessagesTabProps) {
  const [thread, setThread] = useState<CoachThread | null>(null)
  const [failed, setFailed] = useState(false)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)

  const load = useCallback(async () => {
    try {
      setThread(await fetchThread(client.id))
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [client.id])

  // Relu quand l'accord ou le réglage change : la liste peut se vider ou s'ouvrir.
  const { messaging, healthConsent, coachingEndedOn } = client
  useEffect(() => {
    void load()
    const timer = window.setInterval(() => {
      if (!document.hidden) void load()
    }, REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [load, messaging, healthConsent.status, coachingEndedOn])

  useEffect(() => onDirtyChange(text.trim() !== ''), [text, onDirtyChange])

  if (!thread) {
    return failed ? <LoadError message="Les échanges n’ont pas pu se charger." onRetry={() => void load()} /> : <p className="text-sm text-muted-foreground">Chargement…</p>
  }

  const unread = thread.messages.filter((message) => !message.fromCoach && !message.read).map((message) => message.id)

  async function handleSend() {
    setSending(true)
    try {
      setThread(await sendReply(client.id, text.trim(), thread?.messages.at(-1)?.id ?? 0))
      setText('')
      toast.success('Réponse envoyée.')
    } catch {
      toast.error('Réponse non envoyée. Votre texte est toujours là, réessayez.')
      void load()
    } finally {
      setSending(false)
    }
  }

  async function handleRead() {
    try {
      await markMessagesRead(client.id, unread)
      await load()
    } catch {
      toast.error('Non enregistré. Réessayez.')
    }
  }

  async function handleToggle(open: boolean) {
    try {
      await onSaveClient({ messaging: open })
    } catch {
      toast.error('Réglage non enregistré. Réessayez.')
    }
  }

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <Checkbox checked={messaging} onCheckedChange={(checked) => void handleToggle(checked === true)} />
        Ce client peut m’écrire dans l’application (formule avec suivi)
      </label>

      {thread.closed === 'consent' ? (
        <p className="text-sm text-muted-foreground">
          Les échanges s’ouvriront quand le client aura accepté l’utilisation de ses données de santé : un message peut en parler.
        </p>
      ) : null}

      {thread.closed === 'ended' ? <p className="text-sm text-muted-foreground">Accompagnement terminé : les échanges sont fermés.</p> : null}

      {thread.closed ? null : (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void handleSend()
          }}
        >
          <Textarea aria-label={`Votre message à ${client.name}`} maxLength={2000} placeholder={`Votre message à ${client.name}`} value={text} onChange={(event) => setText(event.target.value)} />
          <div className="flex flex-wrap justify-end gap-2">
            {unread.length > 0 ? (
              <Button type="button" variant="outline" className="h-11" onClick={() => void handleRead()}>
                Tout marquer comme fait
              </Button>
            ) : null}
            <Button type="submit" className="h-11" disabled={sending || !text.trim()}>
              {sending ? 'Envoi…' : 'Envoyer'}
            </Button>
          </div>
        </form>
      )}

      {failed ? <p className="text-sm text-muted-foreground">Liste pas à jour : vérifiez votre réseau.</p> : null}
      {thread.messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun échange pour le moment.</p>
      ) : (
        <ul className="flex flex-col gap-3" aria-label={`Échanges avec ${client.name}`}>
          {latestExchangeFirst(thread.messages).map((message) => (
            <MessageItem
              key={message.id}
              mine={message.fromCoach}
              author={client.name}
              date={message.createdAt}
              message={message}
              note={message.fromCoach ? (message.read ? 'vu' : undefined) : message.read ? undefined : 'à traiter'}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
