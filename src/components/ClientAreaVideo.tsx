import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import poster from '@/assets/espace-client.jpg'
import video from '@/assets/espace-client.mp4'

const DESCRIPTION =
  'Vidéo sans son de l’espace client, avec des données fictives : la séance du jour, une série validée d’un geste, le minuteur de repos qui se lance, une courbe de progression, puis la réponse du coach à une question.'

/** Présentation de l'espace client, filmée sur ses vrais écrans avec des données fictives. */
export function ClientAreaVideo() {
  const ref = useRef<HTMLVideoElement>(null)
  const stoppedByVisitor = useRef(false)
  const [playing, setPlaying] = useState(false)

  // Lecture seulement quand la vidéo est à l'écran, et jamais d'elle-même chez les visiteurs qui ont demandé
  // moins d'animations sur leur appareil ou qui l'ont mise en pause.
  useEffect(() => {
    const element = ref.current
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) element.pause()
        else if (!stoppedByVisitor.current) void element.play().catch(() => undefined)
      },
      { threshold: 0.4 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  function toggle() {
    const element = ref.current
    if (!element) return
    stoppedByVisitor.current = !element.paused
    if (element.paused) void element.play().catch(() => undefined)
    else element.pause()
  }

  const Icon = playing ? Pause : Play
  return (
    <div className="relative aspect-[4/5] overflow-hidden nuit rounded-lg bg-background shadow-[0_26px_60px_rgb(5_14_32/0.45)]">
      <video
        ref={ref}
        src={video}
        poster={poster}
        className="h-full w-full object-cover"
        aria-label={DESCRIPTION}
        preload="none"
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
        className="absolute right-2 bottom-2 flex size-11 items-center justify-center rounded-lg bg-background/85 text-foreground transition-colors hover:text-primary"
      >
        <Icon className="size-4" aria-hidden />
      </button>
    </div>
  )
}
