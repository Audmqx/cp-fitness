import { motion } from 'framer-motion'
import { Square, Timer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatSeconds } from '@/hooks/useCountdown'
import { cn } from '@/lib/utils'

interface CountdownBarProps {
  phase: 'idle' | 'prepare' | 'running'
  secondsLeft: number
  total: number
  label: string
  onStop: () => void
}

export function CountdownBar({ phase, secondsLeft, total, label, onStop }: CountdownBarProps) {
  if (phase === 'idle') return null
  const progress = phase === 'prepare' ? 100 : total > 0 ? (secondsLeft / total) * 100 : 0
  const ratio = phase === 'prepare' ? 1 : total > 0 ? secondsLeft / total : 0
  const urgent = phase === 'running' && ratio <= 0.15
  const warm = phase === 'running' && ratio > 0.15 && ratio <= 0.4

  const barColor = urgent ? 'var(--destructive)' : warm ? 'var(--primary)' : 'var(--success)'

  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      className="sticky top-0 z-20 -mx-4 mb-3 border-b border-border/70 bg-card/95 px-4 py-2.5 backdrop-blur"
    >
      <div className="flex items-center gap-3">
        <motion.span
          key={phase === 'prepare' ? `prepare-${secondsLeft}` : 'running'}
          initial={phase === 'prepare' ? { scale: 1.3, opacity: 0 } : false}
          animate={urgent ? { scale: [1, 1.12, 1], opacity: 1 } : { scale: 1, opacity: 1 }}
          transition={urgent ? { duration: 1, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
          className={cn('text-2xl font-bold tabular-nums', urgent ? 'text-destructive' : 'text-primary')}
        >
          {phase === 'prepare' ? secondsLeft : formatSeconds(secondsLeft)}
        </motion.span>

        <div className="flex-1">
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: barColor }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: 'linear' }}
            />
          </div>
          <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            {phase === 'prepare' ? (
              <>
                <Timer className="size-3" /> Préparez-vous…
              </>
            ) : (
              label
            )}
          </span>
        </div>

        <Button size="sm" variant="destructive" className="gap-1" onClick={onStop}>
          <Square className="size-3" />
          Stop
        </Button>
      </div>
    </motion.div>
  )
}
