import { useState } from 'react'
import { CheckinDialog } from '@/components/athlete/CheckinDialog'
import { Button } from '@/components/ui/button'
import { useQueuedMessages } from '@/hooks/useQueuedMessages'
import { checkinTime } from '@/lib/messages'
import { useMessages } from '@/stores/useMessages'

/** Sur l'accueil, du vendredi au dimanche, tant que le point de la semaine n'est pas fait. */
export function CheckinPrompt({ today }: { today: Date }) {
  const thread = useMessages((state) => state.thread)
  const queued = useQueuedMessages()
  const [open, setOpen] = useState(false)

  if (!checkinTime(today) || !thread || thread.closed || thread.checkinDone || queued.some((message) => message.kind === 'checkin' && !message.refused)) return null

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/40 bg-primary/10 px-4 py-2 text-sm">
      <p>Comment s’est passée votre semaine ?</p>
      <Button variant="outline" className="h-11 shrink-0" onClick={() => setOpen(true)}>
        Faire le point
      </Button>
      {open ? <CheckinDialog onClose={() => setOpen(false)} /> : null}
    </div>
  )
}
