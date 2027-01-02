import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { ChoiceRow } from '@/components/athlete/ChoiceRow'
import { Button } from '@/components/ui/button'
import { comparedPhotos, photoDate, PHOTO_VIEWS, type PhotoView, type ProgressPhoto } from '@/lib/photos'

interface PhotoCompareProps {
  photos: ProgressPhoto[]
  loadImage: (id: number) => Promise<Blob>
  onDelete: (photo: ProgressPhoto) => void
}

/** Deux dates côte à côte, sans commentaire ni calcul. */
export function PhotoCompare({ photos, loadImage, onDelete }: PhotoCompareProps) {
  const views = PHOTO_VIEWS.filter(({ value }) => photos.some((photo) => photo.view === value))
  const [wantedView, setView] = useState<PhotoView | null>(null)
  const [chosen, setChosen] = useState<{ left?: number; right?: number }>({})
  const view = views.find(({ value }) => value === wantedView)?.value ?? views[0]?.value
  if (!view) return null

  const inView = photos.filter((photo) => photo.view === view)
  const shown = comparedPhotos(photos, view, chosen.left, chosen.right)
  const sides = ['left', 'right'] as const

  return (
    <div className="flex flex-col gap-4">
      {views.length > 1 ? <ChoiceRow label="Vue" options={views} value={view} onChange={setView} /> : null}
      <div className="grid max-w-2xl grid-cols-2 gap-2 sm:gap-4">
        {shown.map((photo, index) => (
          <figure key={sides[index]} className="flex min-w-0 flex-col gap-2">
            {shown.length > 1 ? (
              <select
                aria-label={index === 0 ? 'Date de la photo de gauche' : 'Date de la photo de droite'}
                value={photo.id}
                onChange={(event) => setChosen({ ...chosen, [sides[index]]: Number(event.target.value) })}
                className="h-11 w-full min-w-0 rounded-lg border border-input bg-background px-2 text-base sm:text-sm"
              >
                {inView.map((option) => (
                  <option key={option.id} value={option.id}>
                    {photoDate(option.takenOn)}
                  </option>
                ))}
              </select>
            ) : null}
            <PhotoImage key={photo.id} photo={photo} loadImage={loadImage} />
            <figcaption className="flex items-center justify-between gap-1 text-sm text-muted-foreground">
              {shown.length > 1 ? null : <span>{photoDate(photo.takenOn)}</span>}
              <Button
                variant="ghost"
                className="h-11 px-2"
                aria-label={`Supprimer la photo du ${photoDate(photo.takenOn)}`}
                onClick={() => onDelete(photo)}
              >
                <Trash2 />
                Supprimer
              </Button>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="max-w-2xl text-sm text-muted-foreground">
        La lumière, la posture et l’heure changent une image. Les progrès se lisent aussi dans la force, l’énergie et les mesures.
      </p>
    </div>
  )
}

/** L'image passe par la connexion : elle reste en mémoire le temps de l'affichage, jamais sur l'appareil. */
function PhotoImage({ photo, loadImage }: { photo: ProgressPhoto; loadImage: PhotoCompareProps['loadImage'] }) {
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const label = PHOTO_VIEWS.find(({ value }) => value === photo.view)?.label

  useEffect(() => {
    let stopped = false
    let created: string | null = null
    loadImage(photo.id).then(
      (blob) => {
        if (stopped) return
        created = URL.createObjectURL(blob)
        setUrl(created)
      },
      () => !stopped && setFailed(true),
    )
    return () => {
      stopped = true
      if (created) URL.revokeObjectURL(created)
    }
  }, [photo.id, loadImage])

  return (
    <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-card text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
      {url ? (
        <img src={url} alt={`${label}, ${photoDate(photo.takenOn)}`} className="size-full object-contain object-bottom" />
      ) : (
        <p className="px-3">{failed ? 'Photo indisponible. Vérifiez le réseau, puis rouvrez la page.' : 'Chargement…'}</p>
      )}
    </div>
  )
}
