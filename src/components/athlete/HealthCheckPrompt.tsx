import { Link } from 'react-router-dom'
import type { HealthCheck } from '@/lib/health-consent'

const TEXTS: Partial<Record<HealthCheck, { text: string; link: string }>> = {
  todo: { text: 'Avant votre première séance, une minute de questions sur votre santé.', link: 'Répondre' },
  medical: { text: 'Avant de commencer, montrez l’avis de votre médecin à Charles.', link: 'Comment faire' },
}

export function HealthCheckPrompt({ check }: { check?: HealthCheck | null }) {
  const shown = check ? TEXTS[check] : undefined
  if (!shown) return null
  return (
    <Link to="/entrainement/questionnaire" className="mx-auto mb-4 block max-w-2xl rounded-lg border border-primary/40 bg-accent px-4 py-3 text-sm">
      {shown.text} <span className="font-medium text-primary underline underline-offset-4">{shown.link}</span>
    </Link>
  )
}
