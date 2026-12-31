import { useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import poster from '@/assets/espace-client.jpg'
import video from '@/assets/espace-client.mp4'

const DESCRIPTION =
  'Vidéo sans son de l’espace client : le planning de la semaine, une série notée pendant la séance, le minuteur de repos qui se lance, les courbes de progression, puis le bilan envoyé au coach.'

/** Présentation de l'espace client, filmée sur ses vrais écrans avec des données fictives. */
export function ClientAreaVideo() {
  const ref = useRef<HTMLVideoElement>(null)
  // Pas de lecture automatique pour les visiteurs qui ont demandé moins d'animations sur leur appareil.
  const [autoPlay] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [playing, setPlaying] = useState(false)

  function toggle() {
    const element = ref.current
    if (!element) return
    if (element.paused) void element.play().catch(() => undefined)
    else element.pause()
  }

  const Icon = playing ? Pause : Play
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-border/70">
      <video
        ref={ref}
        src={video}
        poster={poster}
        className="h-full w-full object-cover"
        aria-label={DESCRIPTION}
        autoPlay={autoPlay}
        preload={autoPlay ? 'auto' : 'none'}
        muted
        loop
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Mettre la vidéo en pause' : 'Lire la vidéo'}
        className="absolute right-2 bottom-2 flex size-11 items-center justify-center rounded-full bg-background/70 text-foreground transition-colors hover:text-primary"
      >
        <Icon className="size-4" aria-hidden />
      </button>
    </div>
  )
}
