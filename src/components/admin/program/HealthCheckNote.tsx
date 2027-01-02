import { useState } from 'react'
import { toast } from 'sonner'
import type { HealthCheckUpdate } from '@/api/coachApi'
import { Button } from '@/components/ui/button'
import type { HealthConsent } from '@/lib/health-consent'
import { photoDate } from '@/lib/photos'

interface HealthCheckNoteProps {
  consent: HealthConsent
  ageKnown: boolean
  onSave: (payload: HealthCheckUpdate, message?: string) => Promise<unknown>
}

/** Résultat du questionnaire de santé. Les réponses ne sont jamais connues ici. */
export function HealthCheckNote({ consent: { status, check, checkedOn }, ageKnown, onSave }: HealthCheckNoteProps) {
  const [saving, setSaving] = useState(false)
  if (!ageKnown || status === 'refused') {
    return (
      <p className="rounded-xl border border-primary/40 bg-accent px-4 py-3 text-sm">
        {ageKnown
          ? 'Questionnaire de santé non fait : ce client a refusé l’accord santé. Avant la première séance, puis une fois par an, donnez-lui le questionnaire sur papier, qu’il garde, ou demandez-lui de vous montrer un avis médical favorable. Si un avis est demandé, pas de séance avant de l’avoir vu. Ne notez rien sur sa santé.'
          : 'Âge manquant : le questionnaire de santé ne lui est pas proposé. Ajoutez son âge dans « Profil ».'}
      </p>
    )
  }
  if (!check || check === 'todo' || !checkedOn) return null

  async function save(healthCheck: 'seen' | null, message: string) {
    setSaving(true)
    try {
      await onSave({ healthCheck }, message)
    } catch {
      toast.error('Rien n’a été enregistré. Réessayez.')
    } finally {
      setSaving(false)
    }
  }

  function noteSeen() {
    if (!window.confirm('Vous avez vu un avis médical favorable pour ce client ? Il pourra faire ses séances.')) return
    void save('seen', 'Avis médical noté comme vu.')
  }

  function askAgain() {
    if (!window.confirm('Reposer les questions de santé à ce client ? Le résultat actuel sera effacé.')) return
    void save(null, 'Les questions lui seront reposées à sa prochaine visite.')
  }

  const date = photoDate(checkedOn)
  if (check !== 'medical') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm text-muted-foreground">
        <p>{check === 'seen' ? `Avis médical vu le ${date}.` : `Questionnaire de santé fait le ${date}, aucun avis médical demandé.`}</p>
        <Button variant="link" className="h-11 px-0" disabled={saving} onClick={askAgain}>
          Reposer les questions
        </Button>
      </div>
    )
  }

  return (
    <section className="flex flex-col gap-2 rounded-xl border border-primary/40 bg-accent px-4 py-3 text-sm">
      <h2 className="font-semibold">Avis médical à voir avant la prochaine séance</h2>
      <p>
        Questionnaire rempli le {date}. Pas de séance ni de test en attendant. Regardez l’avis en personne ou en appel vidéo, sans copie ni
        photo, et ne demandez pas quelle réponse a compté. Limites fixées par le médecin : notez-les dans « Bilan de départ ». Avis
        défavorable ou pas clair : le client revoit son médecin.
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <Button className="h-11" disabled={saving} onClick={noteSeen}>
          J’ai vu un avis favorable
        </Button>
        <Button variant="link" className="h-11 px-0" disabled={saving} onClick={askAgain}>
          Il s’est trompé, reposer les questions
        </Button>
      </div>
    </section>
  )
}
