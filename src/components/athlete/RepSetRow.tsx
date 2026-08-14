import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type SetSlot = { load: string; reps: string; note: string } | null

interface RepSetRowProps {
  slotIndex: number
  setCount: number
  targetReps: string
  done: SetSlot
  onValidate: (load: string, reps: string, note: string) => void
}

export function RepSetRow({ slotIndex, setCount, targetReps, done, onValidate }: RepSetRowProps) {
  const [load, setLoad] = useState('')
  const [reps, setReps] = useState('')
  const [note, setNote] = useState('')

  return (
    <AnimatePresence mode="wait" initial={false}>
      {done ? (
        <motion.div
          key="done"
          layout
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="rounded-xl border border-primary/40 bg-primary/10 p-3"
        >
          <p className="text-xs font-semibold text-muted-foreground">
            Série {slotIndex + 1} / {setCount}
          </p>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-xl font-bold tabular-nums text-primary">{done.load || '—'}kg</span>
              <span className="ml-2 text-sm text-muted-foreground">x{done.reps}</span>
            </div>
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
            Série {slotIndex + 1} / {setCount} <span className="text-primary">{targetReps}</span>
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div>
              <p className="mb-1 text-xs text-muted-foreground">Charge (kg)</p>
              <Input inputMode="decimal" placeholder="kg" value={load} onChange={(event) => setLoad(event.target.value)} />
            </div>
            <div>
              <p className="mb-1 text-xs text-muted-foreground">Reps faites</p>
              <Input
                inputMode="numeric"
                placeholder={targetReps}
                value={reps}
                onChange={(event) => setReps(event.target.value)}
              />
            </div>
          </div>
          <Input className="mt-2" placeholder="Note..." value={note} onChange={(event) => setNote(event.target.value)} />
          <motion.div whileTap={{ scale: 0.97 }} className="mt-2">
            <Button className="w-full" disabled={!reps.trim()} onClick={() => onValidate(load, reps, note)}>
              Valider série {slotIndex + 1}
            </Button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
