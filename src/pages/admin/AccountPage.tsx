import { useEffect, useState, type FormEvent } from 'react'
import axios from 'axios'
import { toast } from 'sonner'
import { changeCoachPassword, updateCoachAccount } from '@/api/coachApi'
import { NewPasswordForm } from '@/components/NewPasswordForm'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { failureMessage } from '@/lib/api-errors'
import { useCoachAuth } from '@/stores/useCoachAuth'

function changeErrorMessage(error: unknown): string {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined
  if (status === 422) return 'Mot de passe actuel incorrect.'
  if (status === 429) return 'Trop d’essais. Patientez un peu, puis réessayez.'
  return failureMessage(error)
}

function EmailForm() {
  const email = useCoachAuth((state) => state.coach?.email)
  const loadMe = useCoachAuth((state) => state.loadMe)
  const [newEmail, setNewEmail] = useState('')
  const [confirmEmail, setConfirmEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadMe().catch(() => undefined)
  }, [loadMe])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    // Une faute de frappe enverrait les liens de secours dans la boîte de quelqu'un d'autre.
    if (newEmail.trim().toLowerCase() !== confirmEmail.trim().toLowerCase()) {
      toast.error('Les deux adresses ne sont pas identiques.', { id: 'email' })
      return
    }
    setSubmitting(true)
    try {
      const coach = await updateCoachAccount({ email: newEmail.trim(), currentPassword })
      useCoachAuth.setState({ coach })
      setNewEmail('')
      setConfirmEmail('')
      setCurrentPassword('')
      toast.success(`Adresse changée. Connectez-vous désormais avec ${coach.email}.`, { id: 'email', duration: 10_000 })
    } catch (error) {
      const refused = axios.isAxiosError(error) && error.response?.status === 422
      const wrongEmail = refused && Boolean(error.response?.data?.errors?.email)
      toast.error(wrongEmail ? 'Vérifiez la nouvelle adresse e-mail.' : changeErrorMessage(error), { id: 'email' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void handleSubmit(event)}>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {email ? (
          <>
            Adresse actuelle : <strong className="font-medium break-all text-foreground">{email}</strong>.{' '}
          </>
        ) : null}
        Elle sert à vous connecter et à recevoir le lien « mot de passe oublié » : choisissez une boîte que vous lisez.
      </p>
      <div className="flex flex-col gap-2">
        <Label htmlFor="newEmail">Nouvelle adresse e-mail</Label>
        <Input
          id="newEmail"
          type="email"
          className="h-11"
          value={newEmail}
          onChange={(event) => setNewEmail(event.target.value)}
          autoComplete="email"
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirmEmail">Retapez la nouvelle adresse</Label>
        <Input
          id="confirmEmail"
          type="email"
          className="h-11"
          value={confirmEmail}
          onChange={(event) => setConfirmEmail(event.target.value)}
          autoComplete="off"
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="emailCurrentPassword">Mot de passe actuel</Label>
        <Input
          id="emailCurrentPassword"
          type="password"
          className="h-11"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          autoComplete="current-password"
          required
        />
      </div>
      <Button type="submit" className="h-11" disabled={submitting}>
        Changer mon adresse
      </Button>
    </form>
  )
}

export function AccountPage() {
  // Changer la clé vide le formulaire.
  const [formKey, setFormKey] = useState(0)

  async function handleSubmit(password: string, currentPassword: string) {
    try {
      await changeCoachPassword(currentPassword, password)
      setFormKey((key) => key + 1)
      toast.success('Mot de passe changé. Vos autres appareils sont déconnectés.', { id: 'new-password' })
    } catch (error) {
      toast.error(changeErrorMessage(error), { id: 'new-password' })
    }
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <h1 className="text-xl font-semibold">Mon compte</h1>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Mon adresse de connexion</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <EmailForm />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Changer mon mot de passe</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
            Votre compte ouvre tous les dossiers clients. Choisissez un mot de passe que vous n’utilisez nulle part
            ailleurs, par exemple quatre mots sans rapport entre eux.
          </p>
          <NewPasswordForm
            key={formKey}
            askCurrent
            minLength={12}
            submitLabel="Changer mon mot de passe"
            onSubmit={handleSubmit}
          />
        </CardContent>
      </Card>
    </div>
  )
}
