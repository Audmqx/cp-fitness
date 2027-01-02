import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { deleteClientPhoto, fetchClientPhotoImage, fetchClientPhotos, type ClientProfile } from '@/api/coachApi'
import { LoadError } from '@/components/LoadError'
import { PhotoCompare } from '@/components/PhotoCompare'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { photoDate, type PhotoAlbum, type ProgressPhoto } from '@/lib/photos'

interface PhotosTabProps {
  client: ClientProfile
  onSaveClient: (payload: Partial<ClientProfile>, message?: string) => Promise<ClientProfile>
}

const WAITING: Record<'health' | 'consent', string> = {
  health: 'Le client doit d’abord accepter l’utilisation de ses données de santé.',
  consent: 'En attente de l’accord du client, dans « Mon parcours », « Progression », « Mes photos d’évolution ». C’est facultatif : ne le relancez pas.',
}

/** Photos ajoutées par le client. Le coach ouvre, regarde, retire ; il n'ajoute rien. */
export function PhotosTab({ client, onSaveClient }: PhotosTabProps) {
  const [album, setAlbum] = useState<PhotoAlbum | null>(null)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [endedOn, setEndedOn] = useState(client.coachingEndedOn ?? '')
  const open = client.photos
  const clientId = client.id

  const load = useCallback(() => {
    let stopped = false
    setFailed(false)
    fetchClientPhotos(clientId).then(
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
  }, [clientId])

  useEffect(() => {
    if (open) return load()
  }, [open, load])

  const loadImage = useCallback((id: number) => fetchClientPhotoImage(clientId, id), [clientId])

  async function save(payload: Partial<ClientProfile>, message: string) {
    setSaving(true)
    try {
      await onSaveClient(payload, message)
      return true
    } catch {
      toast.error('Rien n’a été enregistré. Réessayez.')
      return false
    } finally {
      setSaving(false)
    }
  }

  async function close() {
    if (!window.confirm('Fermer les photos pour ce client ? Celles qu’il a ajoutées seront effacées définitivement.')) return
    if (await save({ photos: false }, 'Photos fermées et effacées.')) setAlbum(null)
  }

  async function saveEnd() {
    if (endedOn && !window.confirm(`Noter la fin de l’accompagnement au ${photoDate(endedOn)} ? Ses photos seront effacées définitivement 3 mois après cette date.`)) return
    if (await save({ coachingEndedOn: endedOn || null }, endedOn ? 'Date de fin enregistrée.' : 'Date de fin retirée.')) load()
  }

  async function remove(photo: ProgressPhoto) {
    if (!window.confirm(`Supprimer définitivement la photo du ${photoDate(photo.takenOn)} ? Le client ne la verra plus.`)) return
    try {
      setAlbum(await deleteClientPhoto(clientId, photo.id))
      toast.success('Photo supprimée.')
    } catch {
      toast.error('La photo n’a pas été supprimée. Réessayez.')
    }
  }

  if (client.age === null) {
    return <p className="text-sm text-muted-foreground">Les photos sont réservées aux adultes. Renseignez d’abord l’âge du client dans « Profil ».</p>
  }

  if (!open) {
    return (
      <div className="flex max-w-2xl flex-col gap-4 text-sm">
        <p>
          Votre client peut ajouter une photo de temps en temps, et vous comparez deux dates ensemble. C’est fermé au départ : posez-lui
          d’abord la question.
        </p>
        <p className="rounded-lg border border-primary/40 bg-accent px-4 py-3">
          « Est-ce que des photos vous aideraient, ou préférez-vous suivre vos mesures et vos performances ? »
        </p>
        <p className="text-muted-foreground">
          À proposer, jamais à imposer. En cas de trouble alimentaire actuel ou passé, ou si se regarder est difficile, laissez fermé et
          suivez plutôt la force et la forme. Si la personne semble en souffrance, conseillez-lui d’en parler à son médecin. Ne notez pas la raison ici.
        </p>
        <Button className="h-11 self-start" disabled={saving} onClick={() => void save({ photos: true }, 'Photos ouvertes pour ce client.')}>
          Ouvrir les photos pour ce client
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {failed ? <LoadError message="Les photos n’ont pas pu se charger." onRetry={load} /> : null}
      {!album && !failed ? <p className="text-sm text-muted-foreground">Chargement…</p> : null}
      {album?.closed === 'health' || album?.closed === 'consent' ? <p className="text-sm">{WAITING[album.closed]}</p> : null}
      {album && album.closed === null ? (
        album.photos.length > 0 ? (
          <PhotoCompare photos={album.photos} loadImage={loadImage} onDelete={(photo) => void remove(photo)} />
        ) : (
          <p className="text-sm text-muted-foreground">Aucune photo pour l’instant. C’est le client qui les ajoute depuis son téléphone.</p>
        )
      ) : null}

      <ul className="flex max-w-2xl list-disc flex-col gap-1.5 pl-4 text-sm text-muted-foreground marker:text-primary">
        <li>Demandez d’abord au client ce qu’il remarque, sans commenter son corps. Si les photos lui pèsent, proposez d’arrêter.</li>
        <li>En séance, utilisez le téléphone du client, pas le vôtre.</li>
        <li>Une photo ne sert ni à estimer une masse grasse, ni à juger une posture.</li>
        <li>Ne faites ni copie ni capture. Publier une photo demande un autre accord, écrit, pour cette photo.</li>
      </ul>

      <section className="flex max-w-2xl flex-col gap-3 rounded-lg border p-4">
        <Label htmlFor="photos-end">Fin de l’accompagnement</Label>
        <p className="text-sm text-muted-foreground">À remplir quand le client arrête. Il ne peut plus ajouter de photo, et toutes sont effacées 3 mois après.</p>
        <div className="flex flex-wrap gap-2">
          <Input id="photos-end" type="date" className="h-11 w-44 [color-scheme:dark]" value={endedOn} onChange={(event) => setEndedOn(event.target.value)} />
          <Button variant="outline" className="h-11" disabled={saving || endedOn === (client.coachingEndedOn ?? '')} onClick={() => void saveEnd()}>
            Enregistrer la date
          </Button>
        </div>
      </section>

      <Button variant="outline" className="h-11 self-start" disabled={saving} onClick={() => void close()}>
        Fermer et effacer les photos
      </Button>
    </div>
  )
}
