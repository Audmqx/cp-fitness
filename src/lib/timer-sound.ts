/**
 * Bip sonore de fin de chrono — reproduit fidèlement JJ_audioInit/JJ_playTones/JJ_beep/JJ_timerDing
 * du legacy (legacy/CP_Coaching_Premium_V15.html:3572-3609). Séquence de 3 tons sinusoïdaux
 * (880Hz, 880Hz, 1046Hz) via Web Audio API, plus vibration haptique si disponible.
 */

let audioContext: AudioContext | null = null

interface WindowWithWebkitAudio {
  webkitAudioContext?: typeof AudioContext
}

function getAudioContextClass(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null
  // Safari/iOS legacy prefix — not in the standard lib.dom Window type.
  const legacyWindow = window as unknown as WindowWithWebkitAudio
  return window.AudioContext ?? legacyWindow.webkitAudioContext ?? null
}

/** À appeler au premier geste utilisateur pour débloquer l'AudioContext (iOS notamment). */
export function initTimerAudio(): void {
  if (audioContext) return
  try {
    const AudioContextClass = getAudioContextClass()
    if (!AudioContextClass) return
    audioContext = new AudioContextClass()
    if (audioContext.state === 'suspended') void audioContext.resume()
  } catch {
    // Web Audio indisponible — silencieux, comme le legacy.
  }
}

function playTones(): void {
  if (!audioContext) return
  try {
    const ct = audioContext.currentTime
    const tones: [frequency: number, offset: number, duration: number][] = [
      [880, 0, 0.12],
      [880, 0.2, 0.12],
      [1046, 0.4, 0.2],
    ]
    for (const [frequency, offset, duration] of tones) {
      const oscillator = audioContext.createOscillator()
      const gain = audioContext.createGain()
      oscillator.connect(gain)
      gain.connect(audioContext.destination)
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency
      gain.gain.setValueAtTime(0, ct + offset)
      gain.gain.linearRampToValueAtTime(0.35, ct + offset + 0.01)
      gain.gain.linearRampToValueAtTime(0, ct + offset + duration)
      oscillator.start(ct + offset)
      oscillator.stop(ct + offset + duration + 0.05)
    }
  } catch {
    // Silencieux comme le legacy.
  }
}

function beep(): void {
  try {
    if (!audioContext) initTimerAudio()
    if (!audioContext) return
    if (audioContext.state === 'running') {
      playTones()
      return
    }
    if (audioContext.state === 'closed') {
      const AudioContextClass = getAudioContextClass()
      if (!AudioContextClass) return
      audioContext = new AudioContextClass()
    }
    void audioContext
      .resume()
      .then(() => playTones())
      .catch(() => {
        try {
          const AudioContextClass = getAudioContextClass()
          if (!AudioContextClass) return
          audioContext = new AudioContextClass()
          playTones()
        } catch {
          // Silencieux.
        }
      })
  } catch {
    // Silencieux.
  }
}

/** Point d'entrée unique du bip de fin de chrono — cf. JJ_timerDing. */
export function playTimerDing(): void {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate([300, 150, 300])
  }
  beep()
}
