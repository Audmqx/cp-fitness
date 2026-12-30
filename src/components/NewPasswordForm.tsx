import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface NewPasswordFormProps {
  submitLabel: string
  minLength: number
  /** Demande aussi le mot de passe actuel. */
  askCurrent?: boolean
  onSubmit: (password: string, currentPassword: string) => Promise<void>
}

export function NewPasswordForm({ submitLabel, minLength, askCurrent = false, onSubmit }: NewPasswordFormProps) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (password.length < minLength) {
      toast.error(`Le mot de passe doit contenir au moins ${minLength} caractères`, { id: 'new-password' })
      return
    }
    if (password !== confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas', { id: 'new-password' })
      return
    }
    setSubmitting(true)
    try {
      await onSubmit(password, currentPassword)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void handleSubmit(event)}>
      {askCurrent ? (
        <PasswordField
          id="currentPassword"
          label="Mot de passe actuel"
          autoComplete="current-password"
          value={currentPassword}
          onChange={setCurrentPassword}
        />
      ) : null}
      <PasswordField
        id="password"
        label={`${askCurrent ? 'Nouveau mot de passe' : 'Mot de passe'} (${minLength} caractères minimum)`}
        autoComplete="new-password"
        value={password}
        onChange={setPassword}
      />
      <PasswordField
        id="confirmPassword"
        label={askCurrent ? 'Confirmer le nouveau mot de passe' : 'Confirmer le mot de passe'}
        autoComplete="new-password"
        value={confirmPassword}
        onChange={setConfirmPassword}
      />
      <Button type="submit" className="h-11" disabled={submitting}>
        {submitLabel}
      </Button>
    </form>
  )
}

function PasswordField(props: {
  id: string
  label: string
  autoComplete: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={props.id}>{props.label}</Label>
      <Input
        id={props.id}
        type="password"
        className="h-11"
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        autoComplete={props.autoComplete}
        required
      />
    </div>
  )
}
