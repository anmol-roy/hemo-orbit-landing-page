'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, MailCheck } from 'lucide-react'
import { AuthFeedback, SubmitButton, TextField } from './auth-fields'
import { authClient } from '@/lib/auth-client'

export function VerifyEmailForm({ initialEmail }: { initialEmail: string }) {
  const router = useRouter()
  const { data: session } = authClient.useSession()
  const [email, setEmail] = useState(initialEmail)
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; message: string } | null>(null)

  async function handleResend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFeedback(null)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFeedback({ kind: 'error', message: 'Enter a valid email address.' })
      return
    }

    setPending(true)
    const result = await authClient.sendVerificationEmail({ email: email.trim(), callbackURL: '/onboarding' })
    setPending(false)

    if (result.error) {
      setFeedback({ kind: 'error', message: 'We couldn’t send a verification email. Email delivery needs a configured provider and verified sender domain.' })
      return
    }
    setFeedback({ kind: 'success', message: 'If the address is eligible, a verification email will arrive shortly.' })
  }

  function continueAfterVerification() {
    if (!session?.user) {
      setFeedback({ kind: 'error', message: 'Sign in after verifying your email to continue.' })
      return
    }
    if (!session.user.emailVerified) {
      setFeedback({ kind: 'error', message: 'Your email is not verified yet. Open the verification link and try again.' })
      return
    }
    router.replace('/onboarding')
    router.refresh()
  }

  return (
    <div className="auth-form">
      <div className="verification-illustration" aria-hidden="true"><MailCheck /></div>
      <p className="auth-form-copy">We’ll send a secure link to confirm this address. You can continue once you’ve opened the link and signed in.</p>
      <form className="auth-form" onSubmit={handleResend} noValidate>
        <TextField id="verification-email" name="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
        {feedback && <AuthFeedback kind={feedback.kind}>{feedback.message}</AuthFeedback>}
        <SubmitButton pending={pending}>Resend verification email</SubmitButton>
      </form>
      <button className="auth-submit auth-secondary-submit" type="button" onClick={continueAfterVerification}>
        Continue after verification <ArrowRight aria-hidden="true" />
      </button>
    </div>
  )
}
