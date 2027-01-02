import { useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { CONNECTION_ERROR } from '@/lib/api-errors'
import { HEALTH_QUESTIONS, healthResult, QUESTION_COUNT } from '@/lib/health-check'
import { cn } from '@/lib/utils'
import { useHealthConsent } from '@/stores/useHealthConsent'

const ANSWERS = [
  { label: 'Non', value: false },
  { label: 'Oui', value: true },
]

/** Avant la première séance, puis une fois par an. Les réponses ne quittent pas cette page. */
export function HealthCheckPage() {
  const consent = useHealthConsent((state) => state.consent)
  const sendCheck = useHealthConsent((state) => state.sendCheck)
  const [answers, setAnswers] = useState<(boolean | undefined)[]>([])
  const [again, setAgain] = useState(false)
  const [sending, setSending] = useState(false)
  const result = healthResult(answers)
  const check = consent?.check
  const load = useHealthConsent((state) => state.load)
  let position = 0

  async function handleSend() {
    if (!result) return
    setSending(true)
    try {
      await sendCheck(result)
      setAgain(false)
      setAnswers([])
      window.scrollTo(0, 0)
    } catch (error) {
      // Déjà reçu malgré une coupure : afficher ce que sait le serveur.
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        try {
          await load()
          setAgain(false)
          setAnswers([])
        } catch {
          toast.error(CONNECTION_ERROR)
        }
        return
      }
      toast.error(axios.isAxiosError(error) && !error.response ? CONNECTION_ERROR : 'Réponse non enregistrée. Réessayez.')
    } finally {
      setSending(false)
    }
  }

  if (!check) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <h1 className="titre text-2xl">Questions de santé</h1>
        <p className="text-sm">
          {consent?.status === 'granted' ? 'Ce questionnaire n’est pas disponible pour le moment. Vérifiez votre réseau.' : 'Ce questionnaire demande d’abord votre accord.'}
        </p>
        <Button asChild variant="outline" className="h-11">
          <Link to="/entrainement/sante">Mes données de santé</Link>
        </Button>
      </div>
    )
  }

  if (check !== 'todo' && !again) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-4" role="status">
        <h1 className="titre text-2xl">{check === 'medical' ? 'Un avis médical avant vos séances' : 'Merci, c’est noté'}</h1>
        {check === 'medical' ? (
          <>
            <p className="text-sm leading-relaxed">
              Une de vos réponses demande l’avis de votre médecin. En attendant, ne faites pas vos séances. Le plus souvent, c’est une simple
              vérification. Si vous avez eu récemment une douleur dans la poitrine, un malaise, une perte de connaissance ou un essoufflement
              inhabituel, voyez un médecin sans attendre.
            </p>
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm leading-relaxed">
              <li>Demandez à votre médecin si vous pouvez suivre un programme de renforcement musculaire et de cardio.</li>
              <li>Montrez son avis à Charles, en personne ou en appel vidéo. Il ne le garde pas. N’envoyez pas de photo.</li>
              <li>Charles le note, adapte vos séances si besoin, et vous vous entraînez.</li>
            </ol>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Vous vous êtes trompé de réponse ? Dites-le à Charles, il peut vous reposer les questions.
            </p>
          </>
        ) : (
          <p className="text-sm leading-relaxed">
            {check === 'seen' ? 'Charles a vu l’avis de votre médecin.' : 'Vous avez répondu non à toutes les questions.'} Ces questions reviennent une fois par an. Elles ne remplacent pas un avis médical : en cas de doute, parlez-en à votre médecin.
          </p>
        )}
        <Button asChild className="h-12">
          <Link to="/entrainement">Retour à l’accueil</Link>
        </Button>
        {check === 'medical' ? null : (
          <Button variant="outline" className="h-11" onClick={() => setAgain(true)}>
            Ma santé a changé, refaire les questions
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 pb-4">
      <div>
        <h1 className="titre text-2xl">Questions de santé</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {QUESTION_COUNT} questions, une minute. Vos réponses ne sont ni envoyées, ni gardées. Charles sait seulement si le questionnaire est
          fait et si un avis médical est demandé. Si vous quittez cette page avant la fin, il faudra recommencer.
        </p>
      </div>
      {HEALTH_QUESTIONS.map(({ title, questions }) => (
        <section key={title} className="flex flex-col gap-3">
          <h2 className="font-semibold text-primary">{title}</h2>
          {questions.map(({ text, help }) => {
            const index = position++
            return (
              <fieldset key={text} aria-describedby={help ? `help-${index}` : undefined} className="rounded-xl border border-border/70 px-4 py-3">
                <legend className="sr-only">{text}</legend>
                <p className="text-sm leading-relaxed" aria-hidden>
                  {text}
                </p>
                {help ? <p id={`help-${index}`} className="mt-1 text-sm text-muted-foreground">{help}</p> : null}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {ANSWERS.map(({ label, value }) => (
                    <label
                      key={label}
                      className={cn(
                        'flex h-11 cursor-pointer items-center justify-center rounded-lg border text-sm font-medium has-focus-visible:ring-2 has-focus-visible:ring-ring',
                        answers[index] === value ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
                      )}
                    >
                      <input
                        type="radio"
                        name={`question-${index}`}
                        className="sr-only"
                        checked={answers[index] === value}
                        onChange={() => setAnswers((current) => Object.assign([...current], { [index]: value }))}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
            )
          })}
        </section>
      ))}
      <Button size="lg" className="h-12" disabled={!result || sending} onClick={() => void handleSend()}>
        {sending ? 'Envoi…' : 'Terminer'}
      </Button>
      {result ? null : <p className="-mt-4 text-center text-sm text-muted-foreground">Répondez à toutes les questions pour terminer.</p>}
    </div>
  )
}
