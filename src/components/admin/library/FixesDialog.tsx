import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { ExerciseField, ExerciseFix } from '@/lib/exercise-review'

const LABELS: Record<ExerciseField, string> = {
  name: 'Nom',
  muscleGroup: 'Groupe',
  equipment: 'Matériel',
  sets: 'Séries',
  reps: 'Reps',
  rir: 'RIR',
  rest: 'Repos',
  note: 'Note',
  videoUrl: 'Vidéo',
}

interface FixesDialogProps {
  fixes: ExerciseFix[]
  /** Exercices ajoutés par le coach, absents du catalogue. */
  unknownNames: string[]
  onClose: () => void
  onApply: (fixes: ExerciseFix[]) => void
}

function renames(fix: ExerciseFix): boolean {
  return fix.changes.some(({ field }) => field === 'name')
}

export function FixesDialog({ fixes, unknownNames, onClose, onApply }: FixesDialogProps) {
  const [skipped, setSkipped] = useState<number[]>([])
  // Les changements de nom d'abord : ce sont ceux à relire avec attention.
  const ordered = [...fixes.filter(renames), ...fixes.filter((fix) => !renames(fix))]
  const chosen = fixes.filter((fix) => !skipped.includes(fix.index))

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Corrections proposées</DialogTitle>
          <DialogDescription>
            Les cases que vous avez modifiées vous-même ne changent pas. Décochez un exercice pour le laisser tel quel.
          </DialogDescription>
        </DialogHeader>
        <ul className="-mx-1 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-1">
          {ordered.map((fix) => (
            <li key={fix.index}>
              <label className="flex cursor-pointer gap-3 rounded-lg border border-border/70 p-3">
                <Checkbox
                  className="mt-0.5"
                  checked={!skipped.includes(fix.index)}
                  onCheckedChange={(checked) =>
                    setSkipped((prev) => (checked ? prev.filter((index) => index !== fix.index) : [...prev, fix.index]))
                  }
                />
                <span className="min-w-0 text-sm">
                  <span className="block font-medium">{fix.name}</span>
                  {fix.changes.map(({ field, before, after }) => (
                    <span key={field} className="mt-1 block text-xs">
                      <span className="text-muted-foreground">{LABELS[field]} : </span>
                      {before ? <del className="text-muted-foreground">{before}</del> : null} {after || '(vide)'}
                    </span>
                  ))}
                  {renames(fix) ? (
                    <span className="mt-1 block text-xs text-primary">
                      Le nom change : sous ce nouveau nom, le client ne verra plus sa charge de la dernière fois. Vérifiez
                      aussi la vidéo, s’il y en a une.
                    </span>
                  ) : null}
                </span>
              </label>
            </li>
          ))}
        </ul>
        {unknownNames.length > 0 ? (
          <p className="max-h-16 shrink-0 overflow-y-auto text-xs text-muted-foreground">
            Non vérifiés, car ajoutés par vous : {unknownNames.join(', ')}.
          </p>
        ) : null}
        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={onClose}>
            Annuler
          </Button>
          <Button className="h-11" disabled={chosen.length === 0} onClick={() => onApply(chosen)}>
            {chosen.length > 1 ? `Corriger ${chosen.length} exercices` : 'Corriger'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
