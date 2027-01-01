import { useState } from 'react'
import { toast } from 'sonner'
import { ChoiceRow } from '@/components/athlete/ChoiceRow'
import { PainAdvice } from '@/components/athlete/PainAdvice'
import { postMessage } from '@/components/athlete/send-message'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { DIFFICULTY, ENERGY } from '@/lib/messages'

/** Trois questions rapides, une fois par semaine. */
export function CheckinDialog({ onClose }: { onClose: () => void }) {
  const [energy, setEnergy] = useState<number | null>(null)
  const [difficulty, setDifficulty] = useState<keyof typeof DIFFICULTY | null>(null)
  const [pain, setPain] = useState<boolean | null>(null)
  const [zone, setZone] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSend() {
    if (energy === null || difficulty === null || pain === null) return
    setSending(true)
    const kept = await postMessage({
      kind: 'checkin',
      data: { energy, difficulty, pain, ...(pain && zone.trim() ? { zone: zone.trim() } : {}) },
      body: body.trim() || null,
    })
    setSending(false)
    if (!kept) return
    if (navigator.onLine) toast.success('Point de la semaine envoyé. Merci !')
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Point de la semaine</DialogTitle>
          <DialogDescription>Trois questions pour ajuster la suite.</DialogDescription>
        </DialogHeader>
        <ChoiceRow label="Comment vous sentez-vous ?" options={ENERGY.map((label, index) => ({ value: index + 1, label }))} value={energy} onChange={setEnergy} />
        <ChoiceRow
          label="Vos séances étaient…"
          options={Object.entries(DIFFICULTY).map(([value, label]) => ({ value: value as keyof typeof DIFFICULTY, label }))}
          value={difficulty}
          onChange={setDifficulty}
        />
        <ChoiceRow label="Une douleur ou une gêne ?" options={[{ value: false, label: 'Non' }, { value: true, label: 'Oui' }]} value={pain} onChange={setPain} />
        {pain ? (
          <>
            <Input className="h-11" maxLength={255} aria-label="Zone concernée" placeholder="Où ? Ex. : genou droit" value={zone} onChange={(event) => setZone(event.target.value)} />
            <PainAdvice />
          </>
        ) : null}
        <Textarea maxLength={2000} aria-label="Autre chose à dire, facultatif" placeholder="Autre chose à dire ? (facultatif)" value={body} onChange={(event) => setBody(event.target.value)} />
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          {energy === null || difficulty === null || pain === null ? <p className="text-sm text-muted-foreground">Répondez aux trois questions pour envoyer.</p> : null}
          <Button className="h-11 w-full" disabled={sending || energy === null || difficulty === null || pain === null} onClick={() => void handleSend()}>
            Envoyer à mon coach
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
