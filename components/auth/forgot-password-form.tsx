'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Mail } from 'lucide-react'
import { AuthFeedback, SubmitButton, TextField } from './auth-fields'
import { authClient } from '@/lib/auth-client'

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.')
      return
    }

    setPending(true)
    const result = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: '/reset-password' })
    setPending(false)

    if (result.error) {
      setError('We couldn’t send a recovery email. Email delivery needs a configured provider and verified sender domain.')
      return
    }
    setSent(true)
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      {sent ? (
        <AuthFeedback kind="success">If an account uses this address, recovery instructions will arrive by email.</AuthFeedback>
      ) : (
        <>
          <p className="auth-form-copy">Enter the email address on your account. We’ll send a secure password reset link if it is eligible.</p>
          <TextField id="recovery-email" name="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} icon={<Mail />} required />
          {error && <AuthFeedback kind="error">{error}</AuthFeedback>}
          <SubmitButton pending={pending}>Send recovery link <ArrowRight aria-hidden="true" /></SubmitButton>
        </>
      )}
      <p className="auth-form-footnote"><Link href="/login">Back to sign in</Link></p>
    </form>
  )
}
