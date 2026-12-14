'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Mail, Lock } from 'lucide-react'
import { AuthFeedback, PasswordField, SubmitButton, TextField } from './auth-fields'
import { authClient } from '@/lib/auth-client'

export function AdminLoginForm() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!formData.email || !formData.password) {
      setError('Please fill in all fields.')
      return
    }

    setPending(true)
    try {
      const result = await authClient.signIn.email({
        email: formData.email,
        password: formData.password,
      })

      if (result.error) {
        setError(result.error.message || 'Login failed. Please check your credentials.')
        setPending(false)
        return
      }

      // Check if user is admin
      const session = await authClient.getSession()
      if (session.data?.user?.role !== 'ADMIN') {
        setError('This account does not have admin access.')
        setPending(false)
        return
      }

      // Redirect to admin dashboard
      router.replace('/admin')
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
      setPending(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-shell">
        <div className="auth-header">
          <div className="auth-eyebrow">ADMINISTRATOR</div>
          <h1>Admin Login</h1>
          <p>Sign in to access the admin dashboard and manage Hemo Orbit.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <TextField
            id="admin-email"
            name="email"
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="admin@example.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            icon={<Mail />}
            required
          />

          <PasswordField
            id="admin-password"
            name="password"
            label="Password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required
          />

          {error && <AuthFeedback kind="error">{error}</AuthFeedback>}

          <SubmitButton pending={pending}>
            Sign In <ArrowRight aria-hidden="true" />
          </SubmitButton>

          <p className="auth-form-footnote">
            Don&apos;t have an admin account? <Link href="/admin-register">Create one</Link>
          </p>
          <p className="auth-form-footnote">
            Regular user? <Link href="/login">Sign in here</Link>
          </p>
        </form>

        <div
          style={{
            marginTop: '2rem',
            padding: '1rem',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            color: 'var(--muted-foreground)',
          }}
        >
          <strong>Admin Access:</strong> Only accounts with admin role can access the admin dashboard.
        </div>
      </div>
    </div>
  )
}
