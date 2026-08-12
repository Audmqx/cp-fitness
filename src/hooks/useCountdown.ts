import { useEffect, useRef, useState } from 'react'
import { initTimerAudio, playTimerDing } from '@/lib/timer-sound'

type CountdownPhase = 'idle' | 'prepare' | 'running'

interface CountdownState {
  phase: CountdownPhase
  secondsLeft: number
  total: number
  label: string
}

export function useCountdown(onComplete?: () => void) {
  const [state, setState] = useState<CountdownState>({ phase: 'idle', secondsLeft: 0, total: 0, label: '' })
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  useEffect(() => {
    if (state.phase === 'idle') return
    const interval = setInterval(() => {
      setState((prev) => {
        if (prev.secondsLeft <= 1) {
          if (prev.phase === 'prepare') {
            playTimerDing()
            return { ...prev, phase: 'running', secondsLeft: prev.total }
          }
          clearInterval(interval)
          playTimerDing()
          onCompleteRef.current?.()
          return { phase: 'idle', secondsLeft: 0, total: 0, label: '' }
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 }
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [state.phase])

  function start(totalSeconds: number, label: string, prepareSeconds = 0) {
    initTimerAudio()
    if (prepareSeconds > 0) {
      setState({ phase: 'prepare', secondsLeft: prepareSeconds, total: totalSeconds, label })
    } else {
      setState({ phase: 'running', secondsLeft: totalSeconds, total: totalSeconds, label })
    }
  }

  function stop() {
    setState({ phase: 'idle', secondsLeft: 0, total: 0, label: '' })
  }

  return { ...state, start, stop }
}

export function formatSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}
