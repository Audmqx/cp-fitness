import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LegalLinks } from '@/components/SiteFooter'
import { useClientAuth } from '@/stores/useClientAuth'

export function ActivatePage() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const activate = useClientAuth((state) => state.activate)
  const loading = useClientAuth((state) => state.loading)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!token) {
      toast.error('Lien d\u2019activation invalide')
      return
    }
    if (password.length < 8) {
      toast.error('Le mot de passe doit contenir au moins 8 caract\u00e8res')
      return
    }
    if (password !== confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas')
      return
    }
    try {
      await activate(token, password)
      navigate('/entrainement/sante')
    } catch {
      toast.error('Impossible d\u2019activer le compte, v\u00e9rifiez le lien')
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Activer mon compte</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Mot de passe</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            <Button type="submit" disabled={loading}>
              Activer mon compte
            </Button>
          </form>
          <div className="mt-6">
            <LegalLinks />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
