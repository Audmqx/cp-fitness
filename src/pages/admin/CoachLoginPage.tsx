import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { loginErrorMessage } from '@/lib/api-errors'
import { toast } from 'sonner'
import { AuthCard } from '@/components/AuthCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SESSION_EXPIRED } from '@/api/http'
import { useCoachAuth } from '@/stores/useCoachAuth'

export function CoachLoginPage() {
  const navigate = useNavigate()
  const { search } = useLocation()
  const login = useCoachAuth((state) => state.login)
  const loading = useCoachAuth((state) => state.loading)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    try {
      await login(email, password)
      navigate('/admin')
      if (window.opener) toast.success('C’est bon. Revenez à l’autre onglet pour enregistrer.', { id: 'login', duration: 10_000 })
    } catch (error) {
      toast.error(loginErrorMessage(error), { id: 'login' })
    }
  }

  return (
    <AuthCard title="Connexion coach">
      {search === SESSION_EXPIRED ? (
        <p role="status" className="mb-4 rounded-lg border border-primary/40 bg-accent px-4 py-3 text-sm">
          Votre connexion a expiré. Reconnectez-vous pour continuer.
        </p>
      ) : null}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            className="h-11"
            autoComplete="email"
            autoFocus
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Mot de passe</Label>
          <Input
            id="password"
            type="password"
            className="h-11"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <Button type="submit" disabled={loading} className="mt-2 h-12 text-base">
          {loading ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>
      <Link
        to="/admin/mot-de-passe-oublie"
        className="mt-5 block text-center text-sm text-primary underline-offset-4 hover:underline"
      >
        Mot de passe oublié ?
      </Link>
    </AuthCard>
  )
}
