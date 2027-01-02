import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { uploadPhoto } from '@/api/clientApi'
import { ChoiceRow } from '@/components/athlete/ChoiceRow'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CONNECTION_ERROR } from '@/lib/api-errors'
import { daysSinceLastSeries, isoDay, PHOTO_VIEWS, preparePhoto, type PhotoAlbum, type PhotoView, type ProgressPhoto } from '@/lib/photos'

const TIPS = [
  'Seul sur la photo, en tenue de sport. Le visage n’est pas utile : cadrez du menton aux pieds.',
  'Téléphone posé à hauteur du nombril, à environ 2,50 m, avec le minuteur.',
  'Même endroit, même lumière, même tenue, au même moment de la journée, avant la séance.',
  'Debout, détendu, bras le long du corps, sans contracter ni rentrer le ventre.',
  'Toujours le même côté pour le profil, et la même coupe en haut de l’image.',
]

const CLOSE_SERIES_DAYS = 21

interface AddPhotoProps {
  photos: ProgressPhoto[]
  onAdded: (album: PhotoAlbum) => void
}

export function AddPhoto({ photos, onAdded }: AddPhotoProps) {
  const today = isoDay(new Date())
  const [takenOn, setTakenOn] = useState(today)
  const [view, setView] = useState<PhotoView>('front')
  const [url, setUrl] = useState<string | null>(null)
  const [cropTop, setCropTop] = useState(0)
  const [readable, setReadable] = useState(false)
  const [sending, setSending] = useState(false)
  const [firstSeries] = useState(photos.length === 0)
  const input = useRef<HTMLInputElement>(null)
  const image = useRef<HTMLImageElement>(null)

  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )

  const since = takenOn ? daysSinceLastSeries(photos, takenOn) : null
  const replaces = photos.some((photo) => photo.takenOn === takenOn && photo.view === view)

  function choose(file: File | undefined) {
    if (!file) return
    setReadable(false)
    // La coupe est gardée d'une photo à l'autre : même cadrage, et le visage ne revient pas par oubli.
    setUrl(URL.createObjectURL(file))
  }

  function cancel() {
    setUrl(null)
    setReadable(false)
  }

  async function send() {
    if (!image.current || !takenOn) return
    setSending(true)
    try {
      const album = await uploadPhoto(await preparePhoto(image.current, cropTop), takenOn, view)
      onAdded(album)
      cancel()
      // Enchaîner sur la vue suivante de la même série.
      const missing = PHOTO_VIEWS.find(({ value }) => !album.photos.some((photo) => photo.takenOn === takenOn && photo.view === value))
      if (missing) setView(missing.value)
      toast.success('Photo ajoutée. Votre coach peut la voir.')
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined
      if (axios.isAxiosError(error) && !status) toast.error(CONNECTION_ERROR)
      else if (status === 429) toast.error('Beaucoup de photos en peu de temps. Réessayez dans une heure.')
      else if (status === 403) toast.error(
          (error as { response?: { data?: { closed?: string } } }).response?.data?.closed === 'full'
            ? 'Votre espace est plein. Supprimez d’anciennes photos pour en ajouter.'
            : 'L’ajout de photos est fermé. Rechargez la page.',
        )
      else toast.error('Cette photo n’a pas pu être ajoutée. Essayez-en une autre.')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border/70 p-4">
      <h2 className="text-base font-semibold">Ajouter une photo</h2>
      {/* Une première photo mal prise fausse toutes les comparaisons : conseils ouverts d'office. */}
      <details className="text-sm" open={firstSeries}>
        <summary className="flex min-h-11 cursor-pointer items-center font-medium text-primary">Conseils pour bien comparer</summary>
        <ul className="mt-1 flex list-disc flex-col gap-1.5 pl-4 text-muted-foreground marker:text-primary">
          {TIPS.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </details>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="photo-date">Date de la photo</Label>
        <Input id="photo-date" type="date" min="2000-01-02" max={today} className="h-11 max-w-48 [color-scheme:dark]" value={takenOn} onChange={(event) => setTakenOn(event.target.value)} />
      </div>
      {since !== null && since < CLOSE_SERIES_DAYS ? (
        <p className="text-sm text-muted-foreground">Une série par mois suffit : les changements se voient mieux avec du recul.</p>
      ) : null}
      <ChoiceRow label="Vue" options={PHOTO_VIEWS} value={view} onChange={setView} />

      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-label="Choisir une photo"
        onChange={(event) => {
          choose(event.target.files?.[0])
          event.target.value = ''
        }}
      />

      {url ? (
        <div className="flex flex-col gap-4">
          <div className="relative w-fit max-w-full self-center overflow-hidden rounded-lg">
            <img
              ref={image}
              src={url}
              alt="Aperçu de votre photo"
              className="max-h-[50vh] max-w-full"
              onLoad={() => setReadable(true)}
              onError={() => {
                cancel()
                toast.error('Cette image ne peut pas être lue ici. Essayez une photo JPEG, ou une capture d’écran de la photo.')
              }}
            />
            <div aria-hidden className="absolute inset-x-0 top-0 border-b-2 border-primary bg-background" style={{ height: `${cropTop}%`, visibility: cropTop ? 'visible' : 'hidden' }} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="photo-crop">Couper le haut de l’image (votre visage)</Label>
            <input id="photo-crop" type="range" min={0} max={50} value={cropTop} onChange={(event) => setCropTop(Number(event.target.value))} className="h-11 w-full accent-primary" />
          </div>
          {replaces ? <p className="text-sm text-muted-foreground">Elle remplacera la photo déjà ajoutée pour cette date et cette vue.</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button size="lg" className="h-12 flex-1" disabled={!readable || !takenOn || takenOn > today || sending} onClick={() => void send()}>
              {sending ? 'Envoi…' : 'Ajouter cette photo'}
            </Button>
            <Button size="lg" variant="outline" className="h-12" disabled={sending} onClick={cancel}>
              Annuler
            </Button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Prenez-la plutôt avec l’appareil photo du téléphone, puis choisissez-la ici : vous gardez ainsi l’originale.
          </p>
          <Button size="lg" className="h-12" onClick={() => input.current?.click()}>
            <ImagePlus />
            Prendre ou choisir une photo
          </Button>
        </>
      )}
    </section>
  )
}
