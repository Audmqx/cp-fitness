import { useState } from 'react'
import { ChoiceRow } from '@/components/athlete/ChoiceRow'
import { PainAdvice } from '@/components/athlete/PainAdvice'
import { postMessage } from '@/components/athlete/send-message'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useDraft } from '@/hooks/useDraft'
import { DIFFICULTY, ENERGY } from '@/lib/messages'

const EMPTY = { energy: null as number | null, difficulty: null as keyof typeof DIFFICULTY | null, pain: null as boolean | null, zone: '', body: '' }

/** Trois questions rapides, une fois par semaine. */
export function CheckinDialog({ onClose }: { onClose: () => void }) {
  const [draft, setDraft, clearDraft] = useDraft('checkin', EMPTY)
  const { energy, difficulty, pain, zone, body } = draft
  const set = (changes: Partial<typeof EMPTY>) => setDraft({ ...draft, ...changes })
  const [sending, setSending] = useState(false)

  async function handleSend() {
    if (energy === null || difficulty === null || pain === null) return
    setSending(true)
    const kept = await postMessage({
      kind: 'checkin',
      data: { energy, difficulty, pain, ...(pain && zone.trim() ? { zone: zone.trim() } : {}) },
      body: body.trim() || null,
    }, 'Point de la semaine envoyé. Merci !')
    setSending(false)
    if (!kept) return
    clearDraft()
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Point de la semaine</DialogTitle>
          <DialogDescription>Trois questions pour ajuster la suite.</DialogDescription>
        </DialogHeader>
        <ChoiceRow label="Comment vous sentez-vous ?" options={ENERGY.map((label, index) => ({ value: index + 1, label }))} value={energy} onChange={(energy) => set({ energy })} />
        <ChoiceRow
          label="Vos séances étaient…"
          options={Object.entries(DIFFICULTY).map(([value, label]) => ({ value: value as keyof typeof DIFFICULTY, label }))}
          value={difficulty}
          onChange={(difficulty) => set({ difficulty })}
        />
        <ChoiceRow label="Une douleur ou une gêne ?" options={[{ value: false, label: 'Non' }, { value: true, label: 'Oui' }]} value={pain} onChange={(pain) => set({ pain })} />
        {pain ? (
          <>
            <Input className="h-11" maxLength={255} aria-label="Zone concernée" placeholder="Où ? Ex. : genou droit" value={zone} onChange={(event) => set({ zone: event.target.value })} />
            <PainAdvice />
          </>
        ) : null}
        <Textarea maxLength={2000} disabled={sending} aria-label="Autre chose à dire, facultatif" placeholder="Autre chose à dire ? (facultatif)" value={body} onChange={(event) => set({ body: event.target.value })} />
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          {energy === null || difficulty === null || pain === null ? <p className="text-sm text-muted-foreground">Répondez aux trois questions pour envoyer.</p> : null}
          <Button className="h-11 w-full" disabled={sending || energy === null || difficulty === null || pain === null} onClick={() => void handleSend()}>
            {sending ? 'Envoi…' : 'Envoyer à mon coach'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
