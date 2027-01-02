import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import type { HealthCheck } from '@/lib/health-consent'

const TEXTS: Partial<Record<HealthCheck, { text: string; link: string }>> = {
  todo: { text: 'Avant votre prochaine séance, une minute de questions sur votre santé.', link: 'Répondre' },
  medical: { text: 'Avant votre prochaine séance, montrez l’avis de votre médecin à Charles.', link: 'Comment faire' },
}

export function HealthCheckPrompt({ check }: { check?: HealthCheck | null }) {
  const shown = check ? TEXTS[check] : undefined
  if (!shown) return null
  return (
    <div className="mx-auto mb-4 flex max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-primary/40 bg-accent px-4 py-3 text-sm">
      <p className="min-w-48 flex-1">{shown.text}</p>
      <Button asChild className="h-11">
        <Link to="/entrainement/questionnaire">{shown.link}</Link>
      </Button>
    </div>
  )
}
