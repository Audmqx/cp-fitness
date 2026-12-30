import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'sonner'
import { failureMessage } from '@/lib/api-errors'
import { AuthCard } from '@/components/AuthCard'
import { Button } from '@/components/ui/button'
import { NewPasswordForm } from '@/components/NewPasswordForm'
import { LegalLinks } from '@/components/SiteFooter'
import { useClientAuth } from '@/stores/useClientAuth'

export function ActivatePage() {
  const { token = '' } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const activate = useClientAuth((state) => state.activate)

  const [refused, setRefused] = useState(false)

  async function handleSubmit(password: string) {
    try {
      await activate(token, password)
      navigate('/entrainement/sante')
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 422) setRefused(true)
      else toast.error(failureMessage(error))
    }
  }

  return (
    <AuthCard title="Activer mon compte">
      {refused ? (
        <div role="alert" className="flex flex-col gap-4 text-sm leading-relaxed">
          <p>Ce lien a expiré ou a déjà servi.</p>
          <p className="text-muted-foreground">Compte déjà activé ? Connectez-vous avec votre e-mail et votre mot de passe.</p>
          <Button asChild className="h-11 w-full">
            <Link to="/login">Me connecter</Link>
          </Button>
          <p className="text-muted-foreground">Sinon, demandez un nouveau lien à votre coach.</p>
        </div>
      ) : (
        <NewPasswordForm minLength={8} submitLabel="Activer mon compte" onSubmit={handleSubmit} />
      )}
      <div className="mt-6">
        <LegalLinks />
      </div>
    </AuthCard>
  )
}
