export interface Countdown {
  phase: 'prepare' | 'running'
  /** Heure de fin de l'étape en cours. Se fier à l'heure évite un minuteur figé quand le téléphone se verrouille. */
  endsAt: number
  total: number
  label: string
}

export function startCountdown(totalSeconds: number, label: string, prepareSeconds: number, now: number): Countdown {
  return prepareSeconds > 0
    ? { phase: 'prepare', endsAt: now + prepareSeconds * 1000, total: totalSeconds, label }
    : { phase: 'running', endsAt: now + totalSeconds * 1000, total: totalSeconds, label }
}

/** État du minuteur à l'heure donnée, ou `null` s'il est terminé. */
export function advanceCountdown(countdown: Countdown, now: number): Countdown | null {
  let current = countdown
  if (current.phase === 'prepare' && now >= current.endsAt) {
    current = { ...current, phase: 'running', endsAt: current.endsAt + current.total * 1000 }
  }
  return current.phase === 'running' && now >= current.endsAt ? null : current
}

export function secondsLeft(countdown: Countdown, now: number): number {
  return Math.max(0, Math.ceil((countdown.endsAt - now) / 1000))
}
