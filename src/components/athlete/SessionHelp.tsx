import { useState } from 'react'
import { HeartPulse, MessageCircleQuestion } from 'lucide-react'
import { toast } from 'sonner'
import { postMessage } from '@/components/athlete/send-message'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useDraft } from '@/hooks/useDraft'
import { Textarea } from '@/components/ui/textarea'

interface SessionHelpProps {
  /** Exercices de l'écran. */
  exercises: string[]
  /** Accord santé donné : la gêne peut être notée. */
  canNotePain: boolean
  messagesOpen: boolean
  hasNext: boolean
  onPain: (zone: string) => void
  onNext: () => void
  onStop: () => void
}

/** Pendant la séance : signaler une gêne ou poser une question, sans perdre sa place. */
export function SessionHelp({ exercises, canNotePain, messagesOpen, hasNext, onPain, onNext, onStop }: SessionHelpProps) {
  const [open, setOpen] = useState<'pain' | 'question' | null>(null)
  const [zone, setZone] = useState('')
  const [question, setQuestion, clearQuestion] = useDraft('session-question', '')
  const [sending, setSending] = useState(false)
  const [exercise, setExercise] = useState('')
  const about = exercise || exercises[0] || ''

  function leavePain(then: () => void) {
    if (canNotePain) {
      onPain(zone.trim() || 'Zone non précisée')
      toast.success('C’est noté. Envoyez votre bilan en fin de séance pour prévenir votre coach.')
    }
    setZone('')
    setOpen(null)
    then()
  }

  async function handleQuestion() {
    setSending(true)
    const kept = await postMessage(
      { kind: 'question', exercise: about.slice(0, 255) || null, body: question.trim() },
      'Question envoyée. La réponse arrivera dans « Mon coach ».',
    )
    setSending(false)
    if (!kept) return
    clearQuestion()
    setOpen(null)
  }

  const picker =
    exercises.length > 1 ? (
      <div className="flex flex-wrap gap-2" role="group" aria-label="Exercice concerné">
        {exercises.map((name) => (
          <Button key={name} variant={name === about ? 'default' : 'outline'} aria-pressed={name === about} className="h-auto min-h-11 whitespace-normal" onClick={() => setExercise(name)}>
            {name}
          </Button>
        ))}
      </div>
    ) : null

  return (
    <div className="flex justify-center gap-2">
      <Button variant="outline" className="h-11 flex-1 gap-2" onClick={() => setOpen('pain')}>
        <HeartPulse className="size-4" aria-hidden />
        Une gêne ?
      </Button>
      {messagesOpen ? (
        <Button
          variant="outline"
          className="h-11 flex-1 gap-2"
          onClick={() => {
            setExercise('')
            setOpen('question')
          }}
        >
          <MessageCircleQuestion className="size-4" aria-hidden />
          Une question ?
        </Button>
      ) : null}

      <Dialog open={open === 'pain'} onOpenChange={(next) => (next ? undefined : setOpen(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Une douleur ou une gêne ?</DialogTitle>
            <DialogDescription>
              Arrêtez cet exercice. Si la gêne disparaît, vous pouvez passer au suivant.{canNotePain ? '' : ' Parlez-en aussi directement à votre coach.'}
            </DialogDescription>
          </DialogHeader>
          {canNotePain ? (
            <Input className="h-11" maxLength={120} aria-label="Zone concernée" placeholder="Où ? Ex. : genou droit" value={zone} onChange={(event) => setZone(event.target.value)} />
          ) : null}
          <p className="text-sm">Douleur forte ou inhabituelle, vertige ou essoufflement inhabituel : arrêtez la séance et voyez un médecin sans attendre.</p>
          <p className="text-sm text-muted-foreground">Si la gêne revient ou empire, consultez aussi un médecin.</p>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            {canNotePain && hasNext && !zone.trim() ? <p className="text-sm text-muted-foreground">Dites où avant de passer à la suite, pour que votre coach puisse adapter.</p> : null}
            {hasNext ? (
              <Button className="h-11 w-full" disabled={canNotePain && !zone.trim()} onClick={() => leavePain(onNext)}>
                Passer à l’exercice suivant
              </Button>
            ) : null}
            <Button variant={hasNext ? 'outline' : 'default'} className="h-11 w-full" onClick={() => leavePain(onStop)}>
              Arrêter la séance ici
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={open === 'question'} onOpenChange={(next) => (next ? undefined : setOpen(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Une question pour votre coach</DialogTitle>
            <DialogDescription>{exercises.length > 1 ? 'Sur quel exercice ?' : about}</DialogDescription>
          </DialogHeader>
          {picker}
          <Textarea maxLength={2000} aria-label="Votre question" placeholder="Votre question" disabled={sending} value={question} onChange={(event) => setQuestion(event.target.value)} />
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button className="h-11 w-full" disabled={sending || !question.trim()} onClick={() => void handleQuestion()}>
              {sending ? 'Envoi…' : 'Envoyer ma question'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
