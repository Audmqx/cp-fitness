import { useEffect, useRef, useState } from 'react'
import { advanceCountdown, secondsLeft, startCountdown, type Countdown } from '@/lib/countdown'
import { initTimerAudio, playTimerDing } from '@/lib/timer-sound'

const TICK_MS = 250

interface StartOptions {
  prepareSeconds?: number
  /** Appelé seulement si ce minuteur va au bout : « Stop » ou un autre minuteur l'annulent. */
  onComplete?: () => void
}

export function useCountdown() {
  const [countdown, setCountdown] = useState<Countdown | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const current = useRef<Countdown | null>(null)
  const onComplete = useRef<(() => void) | undefined>(undefined)
  const running = countdown !== null

  function update(next: Countdown | null) {
    current.current = next
    setCountdown(next)
    setNow(Date.now())
  }

  useEffect(() => {
    if (!running) return
    function tick() {
      const before = current.current
      if (!before) return
      const next = advanceCountdown(before, Date.now())
      update(next)
      if (next?.phase !== before.phase) playTimerDing()
      if (!next) {
        const complete = onComplete.current
        onComplete.current = undefined
        complete?.()
      }
    }
    const interval = setInterval(tick, TICK_MS)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [running])

  function start(totalSeconds: number, label: string, options: StartOptions = {}) {
    initTimerAudio()
    onComplete.current = options.onComplete
    update(startCountdown(totalSeconds, label, options.prepareSeconds ?? 0, Date.now()))
  }

  function stop() {
    onComplete.current = undefined
    update(null)
  }

  return {
    phase: countdown?.phase ?? ('idle' as const),
    secondsLeft: countdown ? secondsLeft(countdown, now) : 0,
    total: countdown?.total ?? 0,
    label: countdown?.label ?? '',
    start,
    stop,
  }
}

export function formatSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}
