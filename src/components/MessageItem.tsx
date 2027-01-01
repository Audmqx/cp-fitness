import { messageDetails, messageTitle, type Message } from '@/lib/messages'
import { cn } from '@/lib/utils'

interface MessageItemProps {
  message: Pick<Message, 'kind' | 'exercise' | 'body' | 'data'>
  date: string
  /** Écrit par la personne qui regarde l'écran : à droite. */
  mine: boolean
  author: string
  note?: string
}

/** Un message, affiché pareil chez le client et chez le coach. */
export function MessageItem({ message, date, mine, author, note }: MessageItemProps) {
  const title = messageTitle(message)
  const details = messageDetails(message)
  return (
    <li className={cn('flex flex-col gap-1', mine ? 'items-end' : 'items-start')}>
      <div className={cn('max-w-[85%] rounded-xl px-3 py-2 text-sm break-words', mine ? 'bg-primary/15' : 'border border-border/70 bg-card')}>
        {title ? <p className="font-medium text-primary">{title}</p> : null}
        {details.map((line) => (
          <p key={line}>{line}</p>
        ))}
        {message.body ? <p className="whitespace-pre-line">{message.body}</p> : null}
      </div>
      <p className="px-1 text-xs text-muted-foreground">
        {mine ? 'Vous' : author}, {new Date(date).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
        {note ? <span className="text-foreground"> ({note})</span> : null}
      </p>
    </li>
  )
}
