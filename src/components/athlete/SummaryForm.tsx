import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Send, Signal, SignalHigh, SignalLow, SignalMedium } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PainAdvice } from '@/components/athlete/PainAdvice'
import type { SessionSummary } from '@/db/local'
import { cn } from '@/lib/utils'
import { useHealthConsent } from '@/stores/useHealthConsent'

interface SummaryFormProps {
  summary: SessionSummary
  onChange: (changes: Partial<SessionSummary>) => void
  onSubmit: () => void
  onBack: () => void
}

const RATINGS = [
  { label: 'Difficile', Icon: SignalLow },
  { label: 'Correcte', Icon: SignalMedium },
  { label: 'Bien', Icon: SignalHigh },
  { label: 'Excellent', Icon: Signal },
]

export function SummaryForm({ summary, onChange, onSubmit, onBack }: SummaryFormProps) {
  const { rating, painPresent, painZone, comment } = summary
  const healthConsent = useHealthConsent((state) => state.consent?.status === 'granted')
  const [askPain, setAskPain] = useState(false)
  const painButton = useRef<HTMLButtonElement>(null)
  const painMissing = healthConsent && painPresent === null

  function handleSubmit() {
    if (painMissing) {
      setAskPain(true)
      painButton.current?.focus()
      painButton.current?.scrollIntoView({ block: 'center' })
      return
    }
    onSubmit()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-3"
    >
      <Card className="border border-border/70">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Comment s'est passée cette séance ?</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-4 gap-2">
          {RATINGS.map(({ label, Icon }, index) => {
            const selected = rating === index + 1
            return (
              <motion.button
                key={label}
                type="button"
                aria-pressed={selected}
                whileTap={{ scale: 0.93 }}
                animate={selected ? { scale: 1.04 } : { scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                onClick={() => onChange({ rating: index + 1 })}
                className={cn(
                  'flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-medium transition-colors',
                  selected
                    ? 'border-primary/50 bg-primary/10 text-primary'
                    : 'border-border/70 bg-card/60 text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="size-5" />
                {label}
              </motion.button>
            )
          })}
        </CardContent>
      </Card>

      <Card className="border border-border/70">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Douleur ou gêne pendant la séance ?</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {healthConsent ? (
          <div className="flex gap-2" role="group" aria-label="Douleur ou gêne pendant la séance ?">
            <Button ref={painButton} aria-pressed={painPresent === false} className="h-11 flex-1" variant={painPresent === false ? 'default' : 'outline'} onClick={() => onChange({ painPresent: false, painZone: '' })}>
              Non
            </Button>
            <Button aria-pressed={painPresent === true} className="h-11 flex-1" variant={painPresent ? 'default' : 'outline'} onClick={() => onChange({ painPresent: true })}>
              Oui
            </Button>
          </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Parlez-en directement à votre coach. Sans votre accord sur les données de santé, rien n’est noté ici.
            </p>
          )}
          {painMissing && askPain ? (
            <p role="alert" className="text-sm text-destructive">
              Répondez Oui ou Non avant d’envoyer votre séance.
            </p>
          ) : null}
          {healthConsent && painPresent ? <PainAdvice /> : null}
          {healthConsent && painPresent ? (
            <Input
              className="h-11"
              maxLength={255}
              aria-label="Zone concernée"
              placeholder="Où ? Ex. : genou droit"
              value={painZone}
              onChange={(event) => onChange({ painZone: event.target.value })}
            />
          ) : null}
        </CardContent>
      </Card>

      <div>
        <p className="mb-1 text-sm text-muted-foreground">Un commentaire pour votre coach ? (optionnel)</p>
        <Textarea
          aria-label="Commentaire pour votre coach"
          aria-describedby={healthConsent ? undefined : 'comment-hint'}
          placeholder={healthConsent ? 'Fatigue inhabituelle, sensations particulières...' : 'Exercice à revoir, matériel manquant...'}
          value={comment}
          onChange={(event) => onChange({ comment: event.target.value })}
        />
        {healthConsent ? null : (
          <p id="comment-hint" className="mt-1 text-sm text-muted-foreground">
            N’écrivez rien sur votre santé ici sans avoir donné votre accord pour ces données.
          </p>
        )}
      </div>

      <motion.div whileTap={{ scale: 0.98 }}>
        <Button size="lg" className="h-12 w-full gap-2 shadow-[0_8px_24px_-10px_var(--primary)]" onClick={handleSubmit}>
          <Send className="size-4" />
          Envoyer mes résultats au coach
        </Button>
      </motion.div>
      <Button variant="ghost" className="h-11 w-full text-muted-foreground" onClick={onBack}>
        Revenir à mes séries
      </Button>
    </motion.div>
  )
}
