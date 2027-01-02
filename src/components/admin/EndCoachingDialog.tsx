import { useState } from 'react'
import { toast } from 'sonner'
import type { ClientProfile } from '@/api/coachApi'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { erasureDates, OLDEST_END_DAYS } from '@/lib/coaching-end'
import { isoDay, photoDate } from '@/lib/photos'
import { cn } from '@/lib/utils'

interface EndCoachingDialogProps {
  client: ClientProfile
  onSave: (payload: Partial<ClientProfile>, message: string) => Promise<unknown>
  onClose: () => void
}

const KINDS = [
  { noFollowUp: false, title: 'Il arrête son accompagnement', text: 'Il a déjà commencé avec vous.' },
  { noFollowUp: true, title: 'Pas de suite après le bilan', text: 'Il n’est pas devenu client.' },
]

/** Une date, un motif : l'effacement se fait ensuite tout seul, aux dates affichées. */
export function EndCoachingDialog({ client, onSave, onClose }: EndCoachingDialogProps) {
  const [today] = useState(() => new Date())
  const [date, setDate] = useState(client.coachingEndedOn ?? isoDay(today))
  const [noFollowUp, setNoFollowUp] = useState(client.noFollowUp)
  const [saving, setSaving] = useState(false)
  const shift = (days: number) => isoDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() + days))
  const min = shift(-OLDEST_END_DAYS)
  const max = shift(364)
  const valid = date >= min && date <= max
  const dates = valid ? erasureDates(date, noFollowUp) : null

  async function save() {
    setSaving(true)
    try {
      await onSave({ coachingEndedOn: date, noFollowUp }, 'Fin d’accompagnement notée.')
      onClose()
    } catch {
      toast.error('Rien n’a été enregistré. Réessayez.')
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open || saving ? undefined : onClose())}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Fin d’accompagnement</DialogTitle>
          <DialogDescription>Le site ne prévient pas {client.name}. Vous pouvez revenir en arrière avant l’effacement.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Que se passe-t-il ?">
          {KINDS.map((kind) => (
            <label
              key={kind.title}
              className={cn(
                'flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-4 py-2 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
                kind.noFollowUp === noFollowUp ? 'border-primary bg-accent' : 'border-border',
              )}
            >
              <input type="radio" name="end-kind" className="size-4 accent-primary" checked={kind.noFollowUp === noFollowUp} onChange={() => setNoFollowUp(kind.noFollowUp)} />
              <span>
                <span className="block font-medium">{kind.title}</span>
                <span className="block text-muted-foreground">{kind.text}</span>
              </span>
            </label>
          ))}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="end-date">{noFollowUp ? 'Date de l’appel' : 'Dernier jour'}</Label>
          <Input id="end-date" type="date" className="h-11 w-48 [color-scheme:dark]" min={min} max={max} value={date} onChange={(event) => setDate(event.target.value)} />
        </div>
        {dates ? (
          <div className="rounded-lg border border-primary/40 bg-accent px-4 py-3 text-sm" role="status">
            <p>Échanges et ajout de photos fermés dès le {photoDate(date)}.</p>
            {dates.health ? <p>Santé, photos et échanges effacés à partir du {photoDate(dates.health)}.</p> : null}
            <p>{dates.health ? 'Le reste de la fiche' : 'Fiche entière'} effacé{dates.health ? '' : 'e'} à partir du {photoDate(dates.account)}.</p>
          </div>
        ) : (
          <p className="text-sm" role="alert">
            Choisissez une date entre le {photoDate(min)} et le {photoDate(max)}. C’est plus ancien ? Utilisez « Supprimer ce client ».
          </p>
        )}
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button className="h-11 w-full" disabled={!valid || saving} onClick={() => void save()}>
            {saving ? 'Enregistrement…' : 'Confirmer la fin et l’effacement'}
          </Button>
          <Button variant="ghost" className="h-11 w-full" disabled={saving} onClick={onClose}>
            Annuler
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
