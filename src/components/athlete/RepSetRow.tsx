import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useHealthConsent } from '@/stores/useHealthConsent'
import { EMPTY_DRAFT, sameSet, type SetDraft, type SetSlot } from '@/lib/workout'

interface RepSetRowProps {
  slotIndex: number
  setCount: number
  targetReps: string
  done: SetSlot
  draft: SetDraft
  onDraft: (draft: SetDraft) => void
  onValidate: () => void
  onClear: () => void
}

export function RepSetRow({ slotIndex, setCount, targetReps, done, draft, onDraft, onValidate, onClear }: RepSetRowProps) {
  // La série reste validée tant que la correction n'est pas enregistrée.
  const [editing, setEditing] = useState(() => Boolean(done) && draft !== EMPTY_DRAFT && !sameSet(done ?? EMPTY_DRAFT, draft))
  const number = slotIndex + 1
  const healthConsent = useHealthConsent((state) => state.consent?.status === 'granted')

  function edit() {
    if (!done) return
    onDraft({ load: done.load, reps: done.reps, note: done.note })
    setEditing(true)
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {done && !editing ? (
        <motion.div
          key="done"
          layout
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="rounded-xl border border-primary/40 bg-primary/10 p-3"
        >
          <p className="text-xs font-semibold text-muted-foreground">
            Série {number} / {setCount}
          </p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <div>
              <span className="text-xl font-bold tabular-nums text-primary">{done.load || '—'}kg</span>
              <span className="ml-2 text-sm text-muted-foreground">x{done.reps}</span>
            </div>
            <Button
              variant="ghost"
              className="ml-auto h-11 text-muted-foreground"
              aria-label={`Modifier la série ${number}`}
              onClick={edit}
            >
              <Pencil className="size-4" />
              Modifier
            </Button>
            <motion.span
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 520, damping: 20, delay: 0.08 }}
              className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground"
            >
              <Check className="size-3.5" strokeWidth={3} />
            </motion.span>
          </div>
        </motion.div>
      ) : (
        <motion.div key="input" layout className="rounded-xl border border-border/70 bg-card/60 p-3">
          <p className="text-xs font-semibold text-muted-foreground">
            Série {number} / {setCount} <span className="text-primary">{targetReps}</span>
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label>
              <span className="mb-1 block text-xs text-muted-foreground">Charge (kg)</span>
              <Input
                className="h-11"
                inputMode="decimal"
                placeholder="kg"
                value={draft.load}
                onChange={(event) => onDraft({ ...draft, load: event.target.value })}
              />
            </label>
            <label>
              <span className="mb-1 block text-xs text-muted-foreground">Reps faites</span>
              <Input
                className="h-11"
                inputMode="numeric"
                placeholder={targetReps}
                value={draft.reps}
                onChange={(event) => onDraft({ ...draft, reps: event.target.value })}
              />
            </label>
          </div>
          <Input
            className="mt-2 h-11"
            aria-label={`Note de la série ${number}`}
            placeholder="Note..."
            value={draft.note}
            onChange={(event) => onDraft({ ...draft, note: event.target.value })}
          />
          {!healthConsent ? <p className="mt-1 text-xs text-muted-foreground">N’écrivez rien sur votre santé.</p> : null}
          {!draft.reps.trim() && (draft.load.trim() || draft.note.trim()) ? (
            <p className="mt-2 text-xs text-muted-foreground">Indiquez vos reps pour valider la série.</p>
          ) : null}
          <motion.div whileTap={{ scale: 0.97 }} className="mt-2">
            <Button
              className="h-11 w-full"
              disabled={!draft.reps.trim()}
              onClick={() => {
                onValidate()
                setEditing(false)
              }}
            >
              {editing ? 'Enregistrer la correction' : `Valider série ${number}`}
            </Button>
          </motion.div>
          {editing ? (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                className="h-11"
                onClick={() => {
                  if (done) onDraft(done)
                  setEditing(false)
                }}
              >
                Annuler
              </Button>
              <Button
                variant="outline"
                className="h-11"
                onClick={() => {
                  if (!window.confirm(`Retirer la série ${number} ? Elle ne sera plus comptée.`)) return
                  onClear()
                  onDraft(EMPTY_DRAFT)
                  setEditing(false)
                }}
              >
                Retirer la série
              </Button>
            </div>
          ) : null}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
