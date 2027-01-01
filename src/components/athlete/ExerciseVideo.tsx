import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CirclePlay, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { videoEmbed } from '@/lib/video-embed'

/** La vidéo s'ouvre dans la séance. Rien n'est chargé depuis YouTube ou Vimeo avant l'appui. */
export function ExerciseVideo({ link, exercise }: { link: string; exercise: string }) {
  const [open, setOpen] = useState(false)
  const embed = videoEmbed(link)

  if (!embed) {
    return (
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-11 w-fit items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        <CirclePlay className="size-4" />
        Voir la vidéo
      </a>
    )
  }

  const host = embed.includes('vimeo') ? 'Vimeo' : 'YouTube'

  if (!open) {
    return (
      <div>
      <Button variant="link" className="h-11 w-fit gap-2 px-0" onClick={() => setOpen(true)}>
        <CirclePlay className="size-4" />
        Voir la vidéo ({host})
      </Button>
        <p className="text-xs text-muted-foreground">
          {host} reçoit alors votre adresse IP et peut déposer des cookies.{' '}
          <Link to="/confidentialite" className="underline underline-offset-4">
            En savoir plus
          </Link>
        </p>
      </div>
    )
  }

  const portrait = link.includes('/shorts/')
  return (
    <div className="flex flex-col gap-1">
      <iframe
        src={embed}
        title={`Vidéo : ${exercise}`}
        allow="fullscreen; encrypted-media; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className={portrait ? 'mx-auto aspect-[9/16] max-h-[60dvh] rounded-lg border-0' : 'aspect-video w-full rounded-lg border-0'}
      />
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <Button variant="ghost" className="h-11 gap-2 px-2" onClick={() => setOpen(false)}>
          <X className="size-4" />
          Fermer la vidéo
        </Button>
        <a href={link} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center text-sm text-muted-foreground underline underline-offset-4">
          Ouvrir sur son site
        </a>
      </div>
    </div>
  )
}
