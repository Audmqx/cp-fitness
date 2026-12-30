import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'sonner'
import { failureMessage } from '@/lib/api-errors'
import { AuthCard } from '@/components/AuthCard'
import { NewPasswordForm } from '@/components/NewPasswordForm'
import { useClientAuth } from '@/stores/useClientAuth'
import { useCoachAuth } from '@/stores/useCoachAuth'

export function ResetPasswordPage({ space }: { space: 'client' | 'coach' }) {
  const forCoach = space === 'coach'
  const { token = '' } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const resetClient = useClientAuth((state) => state.resetPassword)
  const resetCoach = useCoachAuth((state) => state.resetPassword)
  const [expired, setExpired] = useState(false)

  async function handleSubmit(password: string) {
    try {
      await (forCoach ? resetCoach(token, password) : resetClient(token, password))
      toast.success('Mot de passe changé.')
      navigate(forCoach ? '/admin' : '/entrainement', { replace: true })
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 422) setExpired(true)
      else toast.error(failureMessage(error))
    }
  }

  return (
    <AuthCard title="Nouveau mot de passe">
      {expired ? (
        <div role="alert" className="flex flex-col gap-4 text-sm leading-relaxed">
          <p>Ce lien a expiré ou a déjà été utilisé.</p>
          <Link to={forCoach ? '/admin/mot-de-passe-oublie' : '/mot-de-passe-oublie'} className="text-primary underline underline-offset-4">
            Demander un nouveau lien
          </Link>
        </div>
      ) : (
        <NewPasswordForm minLength={forCoach ? 12 : 8} submitLabel="Changer mon mot de passe" onSubmit={handleSubmit} />
      )}
    </AuthCard>
  )
}
