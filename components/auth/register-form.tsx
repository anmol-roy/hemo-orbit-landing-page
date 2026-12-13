'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Mail, Phone, UserRound } from 'lucide-react'
import { AuthFeedback, PasswordField, SubmitButton, TextField } from './auth-fields'
import { authClient } from '@/lib/auth-client'

const internationalPhonePattern = /^\+[1-9]\d{7,14}$/

function passwordScore(value: string) {
  return [value.length >= 8, /[A-Z]/.test(value), /[a-z]/.test(value), /\d/.test(value), /[^A-Za-z0-9]/.test(value)].filter(Boolean).length
}

export function RegisterForm() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const score = passwordScore(password)
  const strength = score < 2 ? 'Weak' : score < 4 ? 'Fair' : 'Strong'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const errors: Record<string, string> = {}
    if (name.trim().length < 2) errors.name = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.'
    if (!internationalPhonePattern.test(phoneNumber)) errors.phoneNumber = 'Use international format, such as +14155550100.'
    if (password.length < 8) errors.password = 'Use at least 8 characters.'
    if (password !== confirmation) errors.confirmation = 'Passwords do not match.'
    if (!acceptedTerms) errors.terms = 'Accept the terms to create an account.'
    setFieldErrors(errors)
    if (Object.keys(errors).length) return

    setPending(true)
    const result = await authClient.signUp.email({
      name: name.trim(),
      email: email.trim(),
      password,
      phoneNumber,
    })
    setPending(false)

    if (result.error) {
      setError('We couldn’t create your account. Check your details and try again.')
      return
    }

    router.replace('/onboarding')
    router.refresh()
  }

  return (
    <form className="auth-form auth-form-register" onSubmit={handleSubmit} noValidate>
      <TextField id="register-name" name="name" label="Full name" autoComplete="name" placeholder="Your full name" value={name} onChange={(event) => setName(event.target.value)} icon={<UserRound />} error={fieldErrors.name} maxLength={120} required />
      <TextField id="register-email" name="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} icon={<Mail />} error={fieldErrors.email} maxLength={254} required />
      <TextField id="register-phone" name="phoneNumber" label="Phone number" type="tel" autoComplete="tel" placeholder="+14155550100" value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} icon={<Phone />} error={fieldErrors.phoneNumber} required />
      <PasswordField id="register-password" name="password" label="Password" autoComplete="new-password" placeholder="Create a password" value={password} onChange={(event) => setPassword(event.target.value)} error={fieldErrors.password} required />
      <div className="password-strength" aria-live="polite">
        <div className="password-strength-bars" aria-hidden="true">{[1, 2, 3, 4].map((bar) => <span key={bar} data-active={score >= bar + 1} />)}</div>
        <span>Password strength: <strong>{password ? strength : 'Not set'}</strong></span>
      </div>
      <PasswordField id="register-confirmation" name="confirmation" label="Confirm password" autoComplete="new-password" placeholder="Enter your password again" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} error={fieldErrors.confirmation} required />
      <label className="auth-checkbox auth-terms-check">
        <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} aria-invalid={Boolean(fieldErrors.terms)} />
        <span>I agree to Hemo Orbit&apos;s terms and privacy policy.</span>
      </label>
      {fieldErrors.terms && <span className="auth-field-error" role="alert">{fieldErrors.terms}</span>}
      {error && <AuthFeedback kind="error">{error}</AuthFeedback>}
      <SubmitButton pending={pending}>Create member account <ArrowRight aria-hidden="true" /></SubmitButton>
      <Link href="/onboarding/demo" className="auth-submit auth-secondary-submit">Try the onboarding demo</Link>
      <p className="auth-form-footnote">Already part of the community? <Link href="/login">Sign in</Link></p>
    </form>
  )
}
