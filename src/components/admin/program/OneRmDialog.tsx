import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { estimateOneRepMax, ONE_RM_MAX_REPS, ONE_RM_PERCENTAGES } from '@/lib/protocols'

const toNumber = (text: string) => Number(text.trim().replace(',', '.') || NaN)

/** Aide au choix d'une charge, pendant la préparation des séances. Rien n'est enregistré. */
export function OneRmDialog({ onClose }: { onClose: () => void }) {
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const max = estimateOneRepMax(toNumber(weight), toNumber(reps))
  const filled = weight.trim() !== '' && reps.trim() !== ''

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Calculer une charge</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          À partir d’une série déjà faite proprement, sans tester son maximum. C’est une estimation : commencez plus léger et ajustez.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rm-charge">Charge (kg)</Label>
            <Input id="rm-charge" className="h-11" inputMode="decimal" value={weight} onChange={(event) => setWeight(event.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rm-reps">Répétitions faites</Label>
            <Input id="rm-reps" className="h-11" inputMode="numeric" value={reps} onChange={(event) => setReps(event.target.value)} />
          </div>
        </div>
        {max !== null ? (
          <div className="flex flex-col gap-3" role="status">
            <p className="text-sm">
              Charge maximale estimée (1RM) : <strong>{max.toLocaleString('fr-FR')} kg</strong>
            </p>
            <ul className="grid grid-cols-3 gap-2 text-center">
              {ONE_RM_PERCENTAGES.map((percent) => (
                <li key={percent} className="rounded-lg bg-muted p-2">
                  <span className="block font-semibold">{Math.round((max * percent) / 100)} kg</span>
                  <span className="text-xs text-muted-foreground">{percent} %</span>
                </li>
              ))}
            </ul>
          </div>
        ) : filled ? (
          <p className="text-sm text-primary" role="status">
            Notez une charge en kilos et un nombre entier de répétitions, de 1 à {ONE_RM_MAX_REPS}. Au-delà, le calcul n’est plus fiable.
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
