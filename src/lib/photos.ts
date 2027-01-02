// Version du texte de src/pages/athlete/PhotosPage.tsx, enregistrée avec chaque réponse.
// Si le texte change, changer aussi `PhotoConsent::TEXT_VERSION` côté serveur (un test le vérifie).
export const PHOTO_CONSENT_VERSION = 'photos-2027-01-02-1'

export type PhotoView = 'front' | 'side' | 'back'

export const PHOTO_VIEWS: { value: PhotoView; label: string }[] = [
  { value: 'front', label: 'Face' },
  { value: 'side', label: 'Profil' },
  { value: 'back', label: 'Dos' },
]

export interface ProgressPhoto {
  id: number
  view: PhotoView
  /** AAAA-MM-JJ */
  takenOn: string
}

export interface PhotoAlbum {
  /** Pourquoi rien ne se voit : âge, coupé par le coach, accord santé ou accord photos manquant. */
  closed: 'age' | 'coach' | 'health' | 'consent' | null
  /** Faux aussi quand l'accompagnement est terminé. */
  canAdd: boolean
  consent: { status: 'pending' | 'granted' | 'refused'; answeredAt: string | null }
  /** Il en reste, même quand `photos` est vide parce que la partie est fermée. */
  hasPhotos: boolean
  /** De la plus ancienne à la plus récente. */
  photos: ProgressPhoto[]
}

export function photoDate(takenOn: string): string {
  return new Date(`${takenOn}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
}

/** Date du jour sur l'appareil, et non en heure universelle : après minuit, elles diffèrent. */
export function isoDay(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

/** Les deux photos à comparer dans une vue : celles choisies, sinon la première et la dernière. */
export function comparedPhotos(photos: ProgressPhoto[], view: PhotoView, leftId?: number, rightId?: number): ProgressPhoto[] {
  const inView = photos.filter((photo) => photo.view === view)
  if (inView.length < 2) return inView
  const left = inView.find((photo) => photo.id === leftId) ?? inView[0]
  const right = inView.find((photo) => photo.id === rightId) ?? inView[inView.length - 1]
  return [left, right]
}

const DAY_MS = 86_400_000

/** Jours entre la dernière série et une autre date, ou null s'il n'y a pas d'autre série. */
export function daysSinceLastSeries(photos: ProgressPhoto[], date: string): number | null {
  const others = photos.map((photo) => photo.takenOn).filter((day) => day < date)
  if (others.length === 0) return null
  return Math.round((Date.parse(date) - Date.parse(others.sort()[others.length - 1])) / DAY_MS)
}

/** Limites du serveur : voir `JpegCleaner::MAX_SIDE` et la taille acceptée par l'API (2 Mo). */
const MAX_SIDE = 1600
const MAX_BYTES = 1_900_000

/** Dimensions de l'image envoyée, après avoir coupé `cropTop` % en haut. */
export function outputSize(width: number, height: number, cropTop: number) {
  const top = Math.round((height * cropTop) / 100)
  const kept = height - top
  const scale = Math.min(1, MAX_SIDE / Math.max(width, kept))
  return { top, kept, width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(kept * scale)) }
}

/** Redessine la photo avant l'envoi : plus légère, sans position GPS, et sans la partie coupée. */
export async function preparePhoto(image: HTMLImageElement, cropTop: number): Promise<Blob> {
  const size = outputSize(image.naturalWidth, image.naturalHeight, cropTop)
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('canvas')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, size.width, size.height)
  context.drawImage(image, 0, size.top, image.naturalWidth, size.kept, 0, 0, size.width, size.height)

  for (const quality of [0.85, 0.7, 0.5]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (blob && blob.size <= MAX_BYTES) return blob
  }
  throw new Error('size')
}
