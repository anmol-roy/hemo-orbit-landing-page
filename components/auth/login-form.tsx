'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Mail } from 'lucide-react'
import { AuthFeedback, PasswordField, SubmitButton, TextField } from './auth-fields'
import { authClient } from '@/lib/auth-client'

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    if (!password) {
      setError('Enter your password.')
      return
    }

    setPending(true)
    const result = await authClient.signIn.email({ email, password, rememberMe })
    setPending(false)

    if (result.error) {
      setError('We couldn’t sign you in with those details. Check them and try again.')
      return
    }

    router.replace('/dashboard')
    router.refresh()
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <TextField
        id="login-email"
        name="email"
        label="Email address"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        icon={<Mail />}
        required
      />
      <div className="auth-password-row">
        <PasswordField
          id="login-password"
          name="password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <Link href="/forgot-password" className="auth-inline-link">Forgot password?</Link>
      </div>
      <label className="auth-checkbox">
        <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
        <span>Remember me</span>
      </label>
      {error && <AuthFeedback kind="error">{error}</AuthFeedback>}
      <SubmitButton pending={pending}>Sign in <ArrowRight aria-hidden="true" /></SubmitButton>
      <p className="auth-form-footnote">New to Hemo Orbit? <Link href="/register">Create an account</Link></p>
    </form>
  )
}
