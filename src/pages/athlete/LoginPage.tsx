import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'sonner'
import { CONNECTION_ERROR } from '@/api/http'
import { AuthCard } from '@/components/AuthCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { useClientAuth } from '@/stores/useClientAuth'

export function LoginPage() {
  const navigate = useNavigate()
  const token = useClientAuth((state) => state.token)
  const login = useClientAuth((state) => state.login)
  const loading = useClientAuth((state) => state.loading)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)

  if (token) {
    return <Navigate to="/entrainement" replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    try {
      await login(email, password, rememberMe)
      navigate('/entrainement')
    } catch (error) {
      const unreachable = axios.isAxiosError(error) && !error.response
      toast.error(unreachable ? CONNECTION_ERROR : 'Identifiants incorrects')
    }
  }

  return (
    <AuthCard title="Connexion">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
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
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Mot de passe</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            id="remember-me"
            checked={rememberMe}
            onCheckedChange={(checked) => setRememberMe(checked === true)}
          />
          <Label htmlFor="remember-me" className="text-sm font-normal text-muted-foreground">
            Rester connecté
          </Label>
        </div>
        <Button type="submit" disabled={loading}>
          Se connecter
        </Button>
      </form>
      <Link
        to="/mot-de-passe-oublie"
        className="mt-5 block text-center text-sm text-primary underline-offset-4 hover:underline"
      >
        Mot de passe oublié ?
      </Link>
    </AuthCard>
  )
}
