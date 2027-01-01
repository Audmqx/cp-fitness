import { useState } from 'react'
import { toast } from 'sonner'
import { PainAdvice } from '@/components/athlete/PainAdvice'
import { postMessage } from '@/components/athlete/send-message'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

/** Gêne signalée en dehors d'une séance. */
export function DiscomfortDialog({ onClose }: { onClose: () => void }) {
  const [zone, setZone] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSend() {
    setSending(true)
    const kept = await postMessage({ kind: 'discomfort', data: { zone: zone.trim() }, body: body.trim() || null })
    setSending(false)
    if (!kept) return
    if (navigator.onLine) toast.success('Votre coach est prévenu.')
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Signaler une gêne ou une douleur</DialogTitle>
          <DialogDescription>Votre coach adaptera vos séances.</DialogDescription>
        </DialogHeader>
        <Input className="h-11" maxLength={255} aria-label="Zone concernée" placeholder="Où ? Ex. : genou droit" value={zone} onChange={(event) => setZone(event.target.value)} />
        <Textarea
          maxLength={2000}
          aria-label="Depuis quand et à quel moment, facultatif"
          placeholder="Depuis quand ? À quel moment ? (facultatif)"
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
        <PainAdvice />
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button className="h-11 w-full" disabled={sending || !zone.trim()} onClick={() => void handleSend()}>
            Prévenir mon coach
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
