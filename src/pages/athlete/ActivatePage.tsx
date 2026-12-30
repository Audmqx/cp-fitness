import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AuthCard } from '@/components/AuthCard'
import { NewPasswordForm } from '@/components/athlete/NewPasswordForm'
import { LegalLinks } from '@/components/SiteFooter'
import { useClientAuth } from '@/stores/useClientAuth'

export function ActivatePage() {
  const { token = '' } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const activate = useClientAuth((state) => state.activate)

  async function handleSubmit(password: string) {
    try {
      await activate(token, password)
      navigate('/entrainement/sante')
    } catch {
      toast.error('Impossible d’activer le compte, vérifiez le lien')
    }
  }

  return (
    <AuthCard title="Activer mon compte">
      <NewPasswordForm submitLabel="Activer mon compte" onSubmit={handleSubmit} />
      <div className="mt-6">
        <LegalLinks />
      </div>
    </AuthCard>
  )
}
