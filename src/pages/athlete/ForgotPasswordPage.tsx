import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'sonner'
import { requestPasswordReset } from '@/api/clientApi'
import { CONNECTION_ERROR } from '@/lib/api-errors'
import { AuthCard } from '@/components/AuthCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSending(true)
    try {
      await requestPasswordReset(email)
      setSent(true)
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined
      if (status === 429) toast.error('Trop de demandes. Patientez une minute, puis réessayez.')
      else if (status === 422) toast.error('Vérifiez votre adresse e-mail.')
      else toast.error(CONNECTION_ERROR)
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthCard title="Mot de passe oublié">
      {sent ? (
        <div role="status" className="flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground">
          <p className="text-foreground">
            Si un compte existe avec cette adresse, un e-mail vient de partir. Le lien est valable 1 heure.
          </p>
          <p>Rien reçu ? Regardez dans vos courriers indésirables, ou demandez un lien à votre coach.</p>
        </div>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <p className="text-sm text-muted-foreground">
            Indiquez l’adresse e-mail de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe.
          </p>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>
          <Button type="submit" disabled={sending}>
            {sending ? 'Envoi…' : 'Recevoir le lien'}
          </Button>
        </form>
      )}
      <Link to="/login" className="mt-5 block text-center text-sm text-primary underline-offset-4 hover:underline">
        Retour à la connexion
      </Link>
    </AuthCard>
  )
}
