import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { toast } from 'sonner'
import { answerPhotoConsent, deletePhoto, fetchPhotoImage, fetchPhotos } from '@/api/clientApi'
import { AddPhoto } from '@/components/athlete/AddPhoto'
import { LoadError } from '@/components/LoadError'
import { PhotoCompare } from '@/components/PhotoCompare'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { daysSinceLastSeries, isoDay, photoDate, type PhotoAlbum, type ProgressPhoto } from '@/lib/photos'

const NEW_SERIES_DAYS = 28

const WITHDRAW_WARNING = 'Retirer votre accord ? Toutes vos photos seront effacées de votre espace et de celui de votre coach.'

// Texte de l'accord : toute modification demande une nouvelle version, voir src/lib/photos.ts.
const DETAILS = [
  {
    title: 'Ce qui est gardé',
    text: 'Les photos de votre corps que vous ajoutez (face, profil, dos) et leur date. Elles peuvent révéler des informations sur votre santé. La position GPS et les informations de votre appareil sont retirées.',
  },
  {
    title: 'À quoi ça sert',
    text: 'Seulement à comparer votre évolution dans le temps et à aider votre coach à adapter votre programme. Rien n’est publié sur le site ou les réseaux, ni analysé automatiquement. Une publication demanderait un autre accord, écrit, pour une photo précise.',
  },
  {
    title: 'Qui les voit',
    text: 'Vous et Charles Pennone. L’hébergeur PlanetHoster garde les fichiers, chiffrés ; lui et le prestataire de maintenance n’interviennent que si c’est techniquement nécessaire. N’envoyez pas ces photos par WhatsApp ou Instagram.',
  },
  {
    title: 'Combien de temps',
    text: 'Chaque photo est gardée 24 mois au plus après son ajout. Toutes sont effacées plus tôt : 3 mois après la fin de votre accompagnement, ou après 3 mois sans visite de votre espace, même si vous continuez les séances avec votre coach. L’effacement se fait à la première utilisation du site qui suit. Gardez vos originales si vous y tenez.',
  },
  {
    title: 'Vous gardez la main',
    text: 'Vous pouvez supprimer une photo ou retirer votre accord ici à tout moment. Les photos sont alors effacées aussitôt de votre espace et de celui de votre coach. Une copie chiffrée peut rester un temps dans les sauvegardes de l’hébergeur ; elle n’est pas utilisée pour votre suivi. Retirer votre accord sur vos données de santé efface aussi vos photos. Votre coach peut supprimer une photo inadaptée ou fermer cette partie : les photos sont alors effacées.',
  },
  {
    title: 'Vos droits',
    text: 'Responsable de vos données : Charles Pennone. Vous pouvez demander une copie de vos photos ou exercer vos autres droits à contact@cp-coaching.fr.',
  },
]

export function PhotosPage() {
  const [album, setAlbum] = useState<PhotoAlbum | null>(null)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    let stopped = false
    setFailed(false)
    fetchPhotos().then(
      (loaded) => {
        if (stopped) return
        setAlbum(loaded)
        setFailed(false)
      },
      () => !stopped && setFailed(true),
    )
    return () => {
      stopped = true
    }
  }, [])

  useEffect(load, [load])

  async function answer(granted: boolean) {
    if (!granted && !window.confirm(WITHDRAW_WARNING)) return
    setSaving(true)
    try {
      setAlbum(await answerPhotoConsent(granted))
      toast.success(granted ? 'Merci, votre accord est enregistré.' : 'Accord retiré. Vos photos sont effacées.')
    } catch {
      toast.error('Réponse non enregistrée. Vérifiez le réseau, puis réessayez.')
    } finally {
      setSaving(false)
    }
  }

  async function remove(photo: ProgressPhoto) {
    if (!window.confirm(`Supprimer définitivement la photo du ${photoDate(photo.takenOn)} ?`)) return
    try {
      setAlbum(await deletePhoto(photo.id))
      toast.success('Photo supprimée.')
    } catch {
      toast.error('La photo n’a pas été supprimée. Réessayez.')
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 pb-4">
      <div>
        <Link to="/entrainement/suivi?vue=progression" className="-ml-1 inline-flex min-h-11 items-center gap-1 text-sm text-primary">
          <ChevronLeft className="size-4" />
          Ma progression
        </Link>
        <h1 className="titre text-2xl leading-tight text-balance">Mes photos d’évolution</h1>
      </div>

      {failed ? <LoadError message="Vos photos s’affichent seulement avec du réseau." onRetry={load} /> : null}
      {!album && !failed ? <p className="text-sm text-muted-foreground">Chargement…</p> : null}
      {album ? <Content album={album} saving={saving} onAnswer={(granted) => void answer(granted)} onDelete={(photo) => void remove(photo)} onAlbum={setAlbum} /> : null}
    </div>
  )
}

interface ContentProps {
  album: PhotoAlbum
  saving: boolean
  onAnswer: (granted: boolean) => void
  onDelete: (photo: ProgressPhoto) => void
  onAlbum: (album: PhotoAlbum) => void
}

function Content({ album, saving, onAnswer, onDelete, onAlbum }: ContentProps) {
  // Toujours possible, même partie fermée ou accord à renouveler.
  const withdraw =
    album.consent.status === 'refused' ? null : (
      <Button size="lg" variant="outline" className="h-auto min-h-12 self-start py-3 whitespace-normal" disabled={saving} onClick={() => onAnswer(false)}>
        Retirer mon accord et effacer mes photos
      </Button>
    )

  if (album.closed === 'age' || album.closed === 'coach') {
    return <p className="text-sm text-muted-foreground">Cette partie n’est pas ouverte dans votre espace.</p>
  }

  if (album.closed === 'health') {
    return (
      <>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Une photo du corps peut parler de santé. Répondez d’abord à la question sur{' '}
          <Link to="/entrainement/sante" className="text-primary underline underline-offset-4">
            vos données de santé
          </Link>
          , puis revenez ici.
        </p>
        {album.hasPhotos || album.consent.status === 'granted' ? withdraw : null}
      </>
    )
  }

  if (album.closed === 'consent') {
    return (
      <>
        <ConsentQuestion saving={saving} onAccept={() => onAnswer(true)} />
        {/* Le texte a changé : les photos déjà ajoutées restent effaçables sans accepter le nouveau. */}
        {album.hasPhotos ? withdraw : null}
      </>
    )
  }

  const today = isoDay(new Date())
  const since = album.photos.some((photo) => photo.takenOn === today) ? null : daysSinceLastSeries(album.photos, today)

  return (
    <>
      {album.photos.length > 0 ? (
        <PhotoCompare photos={album.photos} loadImage={fetchPhotoImage} onDelete={onDelete} />
      ) : (
        <p className="text-sm text-muted-foreground">Aucune photo pour l’instant.{album.canAdd ? ' Commencez par une première série : face, profil et dos, ou une seule vue.' : ''}</p>
      )}
      {album.canAdd ? (
        <>
          {since !== null && since >= NEW_SERIES_DAYS ? (
            <p className="text-sm">Vous pouvez ajouter une nouvelle série si vous le souhaitez.</p>
          ) : null}
          <AddPhoto photos={album.photos} onAdded={onAlbum} />
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Votre accompagnement est terminé{album.photos.length > 0 ? ' : vos photos seront effacées 3 mois après sa fin' : ''}.</p>
      )}
      <p className="text-sm text-muted-foreground">Pas envie de photos ? Votre suivi fonctionne très bien sans.</p>
      <details className="text-sm">
        <summary className="flex min-h-11 cursor-pointer items-center font-medium text-primary">Relire ce que j’ai accepté</summary>
        <ConsentText />
      </details>
      {withdraw}
    </>
  )
}

function ConsentText() {
  return (
    <>
      <dl className="flex flex-col divide-y divide-border/70 border-y border-border/70">
        {DETAILS.map(({ title, text }) => (
          <div key={title} className="py-4">
            <dt className="text-sm font-semibold">{title}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Détails et réclamation à la CNIL :{' '}
        <Link to="/confidentialite" className="text-primary underline underline-offset-4">
          politique de confidentialité
        </Link>
        .
      </p>
    </>
  )
}

function ConsentQuestion({ saving, onAccept }: { saving: boolean; onAccept: () => void }) {
  const [adultAlone, setAdultAlone] = useState(false)

  return (
    <>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Ajoutez une photo de temps en temps pour voir votre évolution avec votre coach. <strong className="text-foreground">C’est facultatif.</strong>{' '}
        Refuser ne change rien à votre accompagnement. Réservé aux adultes.
      </p>
      <div>
        <ConsentText />
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <Checkbox checked={adultAlone} onCheckedChange={(checked) => setAdultAlone(checked === true)} />
        J’ai 18 ans ou plus et je serai seul(e) sur mes photos
      </label>
      <div className="flex flex-col gap-3">
        <Button size="lg" className="h-auto min-h-12 py-3 whitespace-normal" disabled={saving || !adultAlone} onClick={onAccept}>
          J’accepte que Charles Pennone garde et regarde mes photos, y compris ce qu’elles peuvent révéler de ma santé, uniquement pour
          suivre mon évolution
        </Button>
        {adultAlone ? null : <p className="text-center text-sm text-muted-foreground">Cochez la case pour pouvoir accepter.</p>}
        <Button asChild size="lg" variant="outline" className="h-12">
          <Link to="/entrainement/suivi?vue=progression">Pas maintenant</Link>
        </Button>
      </div>
    </>
  )
}
