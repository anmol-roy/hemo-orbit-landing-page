'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Lock, Mail, Phone } from 'lucide-react'
import { AuthFeedback, PasswordField, SubmitButton, TextField } from './auth-fields'
import { authClient } from '@/lib/auth-client'
import { setAdminRole } from '@/app/admin/set-admin-role'

export function AdminRegisterForm() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    adminSecret: '',
  })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')

    // Validate secret code
    const expectedSecret = process.env.NEXT_PUBLIC_ADMIN_SECRET || 'admin-secret-123'
    if (formData.adminSecret !== expectedSecret) {
      setError('Invalid admin registration code.')
      return
    }

    // Validate fields
    if (!formData.name || formData.name.trim().length < 2) {
      setError('Enter a valid full name.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError('Enter a valid email address.')
      return
    }
    if (!/^\+[1-9]\d{7,14}$/.test(formData.phoneNumber)) {
      setError('Enter a valid international phone number (e.g., +1234567890).')
      return
    }
    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setPending(true)
    try {
      // Sign up as regular user first
      const signUpResult = await authClient.signUp.email({
        email: formData.email,
        password: formData.password,
        name: formData.name.trim(),
        phoneNumber: formData.phoneNumber,
      })

      if (signUpResult.error) {
        setError(signUpResult.error.message || 'Registration failed. This email might already be in use.')
        setPending(false)
        return
      }

      // Set admin role in database
      const roleResult = await setAdminRole(formData.email)
      if (roleResult.error) {
        setError('Account created but failed to set admin role. Please contact support.')
        setPending(false)
        return
      }

      // Automatically sign in and redirect to admin dashboard
      setSuccess('Admin account created! Redirecting to dashboard...')
      setTimeout(() => {
        router.replace('/admin')
        router.refresh()
      }, 1500)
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
          <h1>Admin Registration</h1>
          <p>Create your admin account with the registration code.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <TextField
            id="admin-name"
            name="name"
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />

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

          <TextField
            id="admin-phone"
            name="phoneNumber"
            label="Phone number"
            type="tel"
            autoComplete="tel"
            placeholder="+1 234 567 8900"
            value={formData.phoneNumber}
            onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
            icon={<Phone />}
            required
          />

          <PasswordField
            id="admin-password"
            name="password"
            label="Password"
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required
          />

          <PasswordField
            id="admin-confirm-password"
            name="confirmPassword"
            label="Confirm password"
            autoComplete="new-password"
            placeholder="Confirm your password"
            value={formData.confirmPassword}
            onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
            required
          />

          <TextField
            id="admin-secret"
            name="adminSecret"
            label="Admin registration code"
            type="password"
            placeholder="Enter the admin code"
            value={formData.adminSecret}
            onChange={(e) => setFormData({ ...formData, adminSecret: e.target.value })}
            icon={<Lock />}
            required
          />

          {error && <AuthFeedback kind="error">{error}</AuthFeedback>}
          {success && <AuthFeedback kind="success">{success}</AuthFeedback>}

          <SubmitButton pending={pending}>
            Create Admin Account <ArrowRight aria-hidden="true" />
          </SubmitButton>

          <p className="auth-form-footnote">
            Regular user? <Link href="/register">Create a member account</Link>
          </p>
          <p className="auth-form-footnote">
            Already have an account? <Link href="/login">Sign in</Link>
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
          <strong>Admin Note:</strong> After registration, your account will need to be approved by the system
          administrator. They will activate your admin privileges in the database.
        </div>
      </div>
    </div>
  )
}
