import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, MessageSquarePlus, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useHealthConsent } from '@/stores/useHealthConsent'
import { formatSet, sameSet, type SetDraft, type SetSlot } from '@/lib/workout'

interface RepSetRowProps {
  slotIndex: number
  setCount: number
  targetReps: string
  done: SetSlot
  /** `null` tant que le client n'a rien touché : les chiffres proposés s'affichent. */
  draft: SetDraft | null
  proposed: SetDraft
  /** Série à faire maintenant : son bouton ressort. */
  next: boolean
  onDraft: (draft: SetDraft) => void
  onValidate: (set: SetDraft) => void
  onClear: () => void
}

export function RepSetRow({ slotIndex, setCount, targetReps, done, draft, proposed, next, onDraft, onValidate, onClear }: RepSetRowProps) {
  // La série reste validée tant que la correction n'est pas enregistrée.
  const [editing, setEditing] = useState(() => done !== null && draft !== null && !sameSet(done, draft))
  const value = draft ?? proposed
  const [noteOpen, setNoteOpen] = useState(value.note !== '')
  const number = slotIndex + 1
  const healthConsent = useHealthConsent((state) => state.consent?.status === 'granted')

  function edit() {
    if (!done) return
    onDraft({ load: done.load, reps: done.reps, note: done.note })
    setNoteOpen(done.note !== '')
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
            <div className="min-w-0 break-words">
              <span className="text-xl font-bold tabular-nums text-primary">{formatSet(done)}</span>
              {done.note ? <p className="text-sm text-muted-foreground">{done.note}</p> : null}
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
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-muted-foreground">
              Série {number} / {setCount} <span className="ml-1 text-primary">Prévu : {targetReps}</span>
            </p>
            {noteOpen ? null : (
              <Button
                variant="ghost"
                className="-my-2 -mr-2 h-11 px-2 text-muted-foreground"
                aria-label={`Ajouter une note à la série ${number}`}
                onClick={() => setNoteOpen(true)}
              >
                <MessageSquarePlus className="size-4" />
                Note
              </Button>
            )}
          </div>
          <div className="mt-2 grid grid-cols-[1fr_1fr_auto] items-end gap-2">
            <label>
              <span className="mb-1 block text-xs text-muted-foreground">Charge (kg)</span>
              <Input
                className="h-11"
                inputMode="decimal"
                placeholder="kg"
                value={value.load}
                onFocus={(event) => event.target.select()}
                onChange={(event) => onDraft({ ...value, load: event.target.value })}
              />
            </label>
            <label>
              <span className="mb-1 block text-xs text-muted-foreground">Répétitions</span>
              <Input
                className="h-11"
                inputMode="numeric"
                value={value.reps}
                onFocus={(event) => event.target.select()}
                onChange={(event) => onDraft({ ...value, reps: event.target.value })}
              />
            </label>
            <motion.div whileTap={{ scale: 0.97 }}>
              <Button
                variant={next || editing ? 'default' : 'outline'}
                className="h-11 px-3"
                aria-label={editing ? `Enregistrer la correction de la série ${number}` : `Valider la série ${number}`}
                disabled={!value.reps.trim()}
                onClick={() => {
                  onValidate(value)
                  setEditing(false)
                }}
              >
                {editing ? 'Enregistrer' : 'Valider'}
              </Button>
            </motion.div>
          </div>
          {!value.reps.trim() ? (
            <p className="mt-2 text-xs text-muted-foreground">Indiquez vos répétitions pour valider la série.</p>
          ) : null}
          {noteOpen ? (
            <>
              <Input
                className="mt-2 h-11"
                aria-label={`Note de la série ${number}`}
                placeholder="Note pour votre coach"
                value={value.note}
                onChange={(event) => onDraft({ ...value, note: event.target.value })}
              />
              {!healthConsent ? <p className="mt-1 text-xs text-muted-foreground">N’écrivez rien sur votre santé.</p> : null}
            </>
          ) : null}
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
