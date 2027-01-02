import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { CONNECTION_ERROR } from '@/lib/api-errors'
import { useHealthConsent } from '@/stores/useHealthConsent'

const ERASE_WARNING =
  'Vos données de santé déjà enregistrées (résultat du questionnaire de santé, antécédents, traitements, douleurs, posture, allergies et aliments à éviter, tabac, alcool, poids, taille, mensurations, tests physiques, mesures de suivi, tests cardio, sommeil, énergie, fatigue, ressenti, votre semaine type) seront effacées de votre espace, sans retour possible, ainsi que vos photos d’évolution, vos échanges écrits avec votre coach, les commentaires et les notes de vos séances. Les copies de sécurité sont effacées après 30 jours environ. Continuer ?'

const REFUSE_WARNING =
  'Votre coach ne pourra noter aucune information de santé. S’il en existe déjà dans votre dossier, elles seront effacées, ainsi que vos photos d’évolution, vos échanges écrits avec lui, les commentaires et les notes de vos séances. Les copies de sécurité sont effacées après 30 jours environ. Confirmer votre refus ?'

const DETAILS = [
  {
    title: 'Ce qui est demandé',
    text: 'Antécédents, blessures, douleurs, traitements, allergies, consommation de tabac ou d’alcool, observations sur votre posture. Poids, taille, mensurations (taille, hanches, poitrine, bras, cuisses…), masse grasse, tests physiques et cardio, mesures de suivi, sommeil, énergie, fatigue et ressenti. Votre coach voit une estimation de vos besoins en calories, calculée avec ces informations et votre activité. Avant de créer votre semaine type de repas, il vous demande si une grossesse, un allaitement, un trouble alimentaire (même passé), une allergie grave, une maladie ou un traitement s’y oppose : cette réponse n’est pas enregistrée. Votre semaine type est gardée dans votre dossier avec le poids, la taille, l’activité, les calories et les protéines utilisés.',
  },
  {
    title: 'Quelques questions avant la première séance',
    text: 'Après votre accord, 9 questions par oui ou non disent si un avis médical est utile avant de commencer. Vos réponses ne sont ni envoyées, ni gardées : votre coach sait seulement si le questionnaire est fait, sa date, et si un avis médical est demandé, puis montré. Les questions reviennent une fois par an. Réservé aux adultes.',
  },
  {
    title: 'Les aliments que vous évitez',
    text: 'Si vous voulez les indiquer. Ne dites pas pourquoi. Certains choix (le porc, par exemple) peuvent laisser deviner une religion ou une conviction : ils servent seulement à choisir les plats de votre semaine type et vos conseils alimentaires, et sont effacés si vous retirez votre accord.',
  },
  {
    title: 'Ce que vous écrivez à votre coach',
    text: 'Dans « Mon coach » et pendant vos séances, vous pouvez signaler une gêne, poser une question et faire le point de la semaine (forme, difficulté, douleur). Ces messages peuvent parler de votre santé : ils demandent le même accord. C’est toujours facultatif. Réservé aux adultes.',
  },
  {
    title: 'À quoi ça sert',
    text: 'Uniquement à adapter vos séances et vos repères alimentaires, dont les calories, à limiter les risques et à vous montrer votre progression dans votre espace. Cela ne remplace pas un avis médical.',
  },
  {
    title: 'Combien de temps',
    text: 'Pendant votre accompagnement, puis 3 mois ; vos échanges écrits, 12 mois au plus. Si vous ne donnez pas suite au bilan, 3 mois après l’appel. Si vous retirez votre accord avant, elles sont effacées aussitôt de votre espace. Une copie de sécurité, qui sert seulement à réparer une panne, peut les garder jusqu’à 30 jours de plus.',
  },
  {
    title: 'Qui y a accès',
    text: 'Charles Pennone et, seulement si nécessaire, l’hébergeur PlanetHoster et le prestataire de maintenance du site. Rien n’est vendu.',
  },
  {
    title: 'Vous gardez la main',
    text: 'Vous pouvez changer d’avis ici à tout moment. En cas de refus, ces données sont effacées, avec vos échanges écrits, les commentaires et les notes de vos séances, car ils ont pu parler de votre santé. Certains exercices, ou l’accompagnement, pourront ne pas être proposés, pour votre sécurité.',
  },
]

export function HealthConsentPage() {
  const navigate = useNavigate()
  const consent = useHealthConsent((state) => state.consent)
  const load = useHealthConsent((state) => state.load)
  const answer = useHealthConsent((state) => state.answer)
  const [saving, setSaving] = useState(false)
  const status = consent?.status ?? 'pending'

  useEffect(() => {
    load().catch(() => undefined)
  }, [load])

  async function handleAnswer(granted: boolean) {
    if (!granted && !window.confirm(status === 'granted' ? ERASE_WARNING : REFUSE_WARNING)) return
    setSaving(true)
    try {
      await answer(granted)
      toast.success(granted ? 'Merci, votre accord est enregistré.' : 'Votre refus est enregistré.')
      if (useHealthConsent.getState().consent?.check === 'todo') navigate('/entrainement/questionnaire')
      else if (status === 'pending') navigate('/entrainement')
    } catch (error) {
      const unreachable = axios.isAxiosError(error) && !error.response
      toast.error(unreachable ? CONNECTION_ERROR : 'Réponse non enregistrée. Rechargez la page, puis réessayez.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 pb-4">
      <div>
        <p className="text-sm font-semibold text-primary">Votre accord</p>
        <h1 className="mt-3 titre text-2xl leading-tight text-balance">Mes données de santé</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Pour adapter vos séances et vos repères alimentaires, votre coach a besoin de votre accord avant de noter des informations de santé. Vous
          êtes libre d’accepter ou de refuser.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          <strong className="text-foreground">Vous avez moins de 18 ans ?</strong> Lisez cette page avec un parent ou votre représentant légal. Vous
          devez être d’accord tous les deux. Sans l’accord écrit de votre parent, votre coach ne note aucune information de santé. Avec
          votre accord, il note seulement les blessures, les douleurs, les allergies et la fatigue. Vous ou votre parent pouvez changer d’avis à tout moment.
        </p>
      </div>

      {consent && consent.status !== 'pending' ? (
        <p className="rounded-lg border border-primary/40 bg-accent px-4 py-3 text-sm" role="status">
          {consent.status === 'granted' ? 'Vous avez accepté' : 'Vous avez refusé'}
          {consent.answeredAt
            ? ` le ${new Date(consent.answeredAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`
            : ''}
          .
        </p>
      ) : null}

      <dl className="flex flex-col divide-y divide-border/70 border-y border-border/70">
        {DETAILS.map(({ title, text }) => (
          <div key={title} className="py-4">
            <dt className="text-sm font-semibold">{title}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</dd>
          </div>
        ))}
      </dl>

      <p className="text-sm leading-relaxed text-muted-foreground">
        Vos autres droits sont expliqués dans la{' '}
        <Link to="/confidentialite" className="text-primary underline underline-offset-4">
          politique de confidentialité
        </Link>
        .
      </p>

      {/* Information pour tous, à part de l'accord : la changer ne demande pas de nouvelle version du texte d'accord. */}
      <section className="rounded-lg border border-border/70 px-4 py-3">
        <h2 className="text-sm font-semibold">Pendant vos séances</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Avancez à votre rythme. Si vous ressentez quelque chose d’inhabituel (douleur, vertige, essoufflement), arrêtez-vous et
          prévenez votre coach : il adaptera la suite avec vous. Si c’est fort ou si cela ne passe pas vite, demandez une aide
          médicale sans attendre. Si une gêne revient ou empire, consultez un médecin.
        </p>
      </section>

      {consent?.check ? (
        <Button asChild variant="outline" className="h-11">
          <Link to="/entrainement/questionnaire">{consent.check === 'todo' ? 'Répondre aux questions de santé' : 'Mon questionnaire de santé'}</Link>
        </Button>
      ) : null}

      <div className="flex flex-col gap-3">
        {status !== 'granted' ? (
          <Button size="lg" className="h-auto min-h-12 py-3 whitespace-normal" disabled={saving} onClick={() => handleAnswer(true)}>
            J’accepte que mes données de santé et mes aliments à éviter soient utilisés pour adapter mes séances et mes repères alimentaires, et suivre ma progression
          </Button>
        ) : null}
        {status !== 'refused' ? (
          <Button
            size="lg"
            variant="outline"
            className="h-auto min-h-12 py-3 whitespace-normal"
            disabled={saving}
            onClick={() => handleAnswer(false)}
          >
            {status === 'granted' ? 'Retirer mon accord et effacer ces données' : 'Je refuse'}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
