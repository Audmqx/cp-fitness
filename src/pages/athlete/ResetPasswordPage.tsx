import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'sonner'
import { CONNECTION_ERROR } from '@/lib/api-errors'
import { AuthCard } from '@/components/AuthCard'
import { NewPasswordForm } from '@/components/athlete/NewPasswordForm'
import { useClientAuth } from '@/stores/useClientAuth'

export function ResetPasswordPage() {
  const { token = '' } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const resetPassword = useClientAuth((state) => state.resetPassword)
  const [expired, setExpired] = useState(false)

  async function handleSubmit(password: string) {
    try {
      await resetPassword(token, password)
      toast.success('Mot de passe changé.')
      navigate('/entrainement', { replace: true })
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 422) setExpired(true)
      else toast.error(CONNECTION_ERROR)
    }
  }

  return (
    <AuthCard title="Nouveau mot de passe">
      {expired ? (
        <div role="alert" className="flex flex-col gap-4 text-sm leading-relaxed">
          <p>Ce lien a expiré ou a déjà été utilisé.</p>
          <Link to="/mot-de-passe-oublie" className="text-primary underline underline-offset-4">
            Demander un nouveau lien
          </Link>
        </div>
      ) : (
        <NewPasswordForm submitLabel="Changer mon mot de passe" onSubmit={handleSubmit} />
      )}
    </AuthCard>
  )
}
