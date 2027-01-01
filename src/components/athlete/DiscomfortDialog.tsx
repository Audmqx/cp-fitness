import { useState } from 'react'
import { PainAdvice } from '@/components/athlete/PainAdvice'
import { postMessage } from '@/components/athlete/send-message'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useDraft } from '@/hooks/useDraft'
import { Textarea } from '@/components/ui/textarea'

/** Gêne signalée en dehors d'une séance. */
export function DiscomfortDialog({ onClose }: { onClose: () => void }) {
  const [draft, setDraft, clearDraft] = useDraft('discomfort', { zone: '', body: '' })
  const { zone, body } = draft
  const [sending, setSending] = useState(false)

  async function handleSend() {
    setSending(true)
    const kept = await postMessage({ kind: 'discomfort', data: { zone: zone.trim() }, body: body.trim() || null }, 'Votre coach est prévenu.')
    setSending(false)
    if (!kept) return
    clearDraft()
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Signaler une gêne ou une douleur</DialogTitle>
          <DialogDescription>Votre coach lira votre message et adaptera si besoin. En attendant, évitez ce qui la déclenche.</DialogDescription>
        </DialogHeader>
        <Input className="h-11" maxLength={255} aria-label="Zone concernée" placeholder="Où ? Ex. : genou droit" value={zone} onChange={(event) => setDraft({ ...draft, zone: event.target.value })} />
        <Textarea
          maxLength={2000} disabled={sending}
          aria-label="Depuis quand et à quel moment, facultatif"
          placeholder="Depuis quand ? À quel moment ? (facultatif)"
          value={body}
          onChange={(event) => setDraft({ ...draft, body: event.target.value })}
        />
        <PainAdvice />
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button className="h-11 w-full" disabled={sending || !zone.trim()} onClick={() => void handleSend()}>
            {sending ? 'Envoi…' : 'Prévenir mon coach'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
