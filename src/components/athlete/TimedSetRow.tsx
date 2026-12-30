import { AnimatePresence, motion } from 'framer-motion'
import { Check, Timer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { SetSlot } from '@/lib/workout'

interface TimedSetRowProps {
  slotIndex: number
  setCount: number
  durationLabel: string
  done: SetSlot
  disabled: boolean
  onStart: () => void
  onClear: () => void
}

export function TimedSetRow({ slotIndex, setCount, durationLabel, done, disabled, onStart, onClear }: TimedSetRowProps) {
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
            <span className="text-xl font-bold tabular-nums text-primary">{done.reps}</span>
            {/* « Refaire » garde la série validée jusqu'au bout du nouveau chrono. */}
            <Button variant="ghost" className="ml-auto h-11 text-muted-foreground" disabled={disabled} onClick={onStart}>
              Refaire
            </Button>
            <Button
              variant="ghost"
              className="mr-2 h-11 text-muted-foreground"
              disabled={disabled}
              onClick={() => {
                if (window.confirm(`Retirer la série ${slotIndex + 1} ? Elle ne sera plus comptée.`)) onClear()
              }}
            >
              Retirer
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
            Série {slotIndex + 1} / {setCount} <span className="text-primary">{durationLabel}</span>
          </p>
          <motion.div whileTap={disabled ? undefined : { scale: 0.97 }} className="mt-2">
            <Button className="h-11 w-full gap-2" disabled={disabled} onClick={onStart}>
              <Timer className="size-4" />
              Démarrer le chrono ({durationLabel})
            </Button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
