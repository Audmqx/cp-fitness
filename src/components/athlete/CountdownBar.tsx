import { Button } from '@/components/ui/button'
import { formatSeconds } from '@/hooks/useCountdown'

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

  return (
    <div className="sticky top-0 z-20 -mx-4 mb-3 border-b bg-card px-4 py-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-2xl font-bold text-primary tabular-nums">
          {phase === 'prepare' ? secondsLeft : formatSeconds(secondsLeft)}
        </span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
        </div>
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {phase === 'prepare' ? 'Préparez-vous…' : label}
        </span>
        <Button size="sm" variant="destructive" onClick={onStop}>
          Stop
        </Button>
      </div>
    </div>
  )
}
