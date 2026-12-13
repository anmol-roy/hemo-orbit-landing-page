'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { AuthFeedback, PasswordField, SubmitButton } from './auth-fields'
import { authClient } from '@/lib/auth-client'

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!token) {
      setError('This reset link is missing or invalid. Request a new one.')
      return
    }
    if (password.length < 8) {
      setError('Use at least 8 characters for your password.')
      return
    }
    if (password !== confirmation) {
      setError('Passwords do not match.')
      return
    }

    setPending(true)
    const result = await authClient.resetPassword({ newPassword: password, token })
    setPending(false)
    if (result.error) {
      setError('This reset link may have expired. Request a new recovery link and try again.')
      return
    }
    setSuccess(true)
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      {success ? (
        <>
          <AuthFeedback kind="success">Your password has been updated. You can sign in with your new password.</AuthFeedback>
          <button className="auth-submit" type="button" onClick={() => router.replace('/login')}>Back to sign in <ArrowRight aria-hidden="true" /></button>
        </>
      ) : (
        <>
          <PasswordField id="new-password" name="password" label="New password" autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(event) => setPassword(event.target.value)} required />
          <PasswordField id="confirm-new-password" name="confirmation" label="Confirm new password" autoComplete="new-password" placeholder="Enter it again" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required />
          {error && <AuthFeedback kind="error">{error}</AuthFeedback>}
          <SubmitButton pending={pending}>Update password <ArrowRight aria-hidden="true" /></SubmitButton>
          <p className="auth-form-footnote"><Link href="/forgot-password">Request another recovery link</Link></p>
        </>
      )}
    </form>
  )
}
