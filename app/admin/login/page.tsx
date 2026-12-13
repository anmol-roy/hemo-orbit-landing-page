'use client'

import { useState } from 'react'
import { authClient } from '@/lib/auth-client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'

export default function AdminLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const result = await authClient.signIn.email(
        {
          email,
          password,
        },
        {
          onSuccess: async () => {
            setSuccess('Login successful!')
            setTimeout(() => {
              router.push('/admin')
            }, 1000)
          },
          onError: (ctx: { error: { message?: string } }) => {
            setError(ctx.error.message || 'Login failed. Please check your credentials.')
          },
        }
      )
    } catch (err) {
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="admin-login-container">
      <div className="admin-login-wrapper">
        <div className="admin-login-header">
          <div className="admin-login-logo">
            <div className="admin-login-logo-icon">🩸</div>
            <h1>Hemo Orbit</h1>
          </div>
          <p className="admin-login-subtitle">Administrator Portal</p>
        </div>

        <form onSubmit={handleSubmit} className="admin-login-form">
          <div className="admin-login-title">
            <h2>Administrator Login</h2>
            <p>Access the admin dashboard</p>
          </div>

          {error && (
            <div className="admin-login-alert admin-login-alert-error">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="admin-login-alert admin-login-alert-success">
              <span>✓</span>
              <span>{success}</span>
            </div>
          )}

          <div className="admin-login-field">
            <label htmlFor="email" className="admin-login-label">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@hemoorbit.com"
              className="admin-login-input"
              required
              disabled={loading}
            />
          </div>

          <div className="admin-login-field">
            <label htmlFor="password" className="admin-login-label">
              Password
            </label>
            <div className="admin-login-password-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="admin-login-input"
                required
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="admin-login-password-toggle"
                disabled={loading}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="admin-login-options">
            <label className="admin-login-checkbox">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={loading}
              />
              <span>Remember me</span>
            </label>
            <Link href="/admin/forgot-password" className="admin-login-link">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            className="admin-login-button"
            disabled={loading || !email || !password}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="admin-login-footer">
          <p>
            Not an administrator?{' '}
            <Link href="/login" className="admin-login-link">
              Back to member login
            </Link>
          </p>
        </div>
      </div>

      <style jsx>{`
        .admin-login-container {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          background: linear-gradient(135deg, #fafafa 0%, #f5f5f5 100%);
          padding: 1rem;
        }

        .admin-login-wrapper {
          width: 100%;
          max-width: 420px;
          background-color: white;
          border: 1px solid #e5e5e5;
          border-radius: 0.75rem;
          padding: 2rem;
          box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1);
        }

        .admin-login-header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .admin-login-logo {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          margin-bottom: 0.5rem;
        }

        .admin-login-logo-icon {
          font-size: 1.5rem;
        }

        .admin-login-logo h1 {
          font-size: 1.5rem;
          font-weight: 700;
          color: #c62828;
          margin: 0;
        }

        .admin-login-subtitle {
          font-size: 0.875rem;
          color: #737373;
          margin: 0.5rem 0 0 0;
        }

        .admin-login-form {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .admin-login-title h2 {
          font-size: 1.25rem;
          font-weight: 600;
          color: #171717;
          margin: 0;
        }

        .admin-login-title p {
          font-size: 0.875rem;
          color: #737373;
          margin: 0.25rem 0 0 0;
        }

        .admin-login-alert {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1rem;
          border-radius: 0.5rem;
          font-size: 0.875rem;
        }

        .admin-login-alert-error {
          background-color: #fef2f2;
          color: #991b1b;
          border: 1px solid #fecaca;
        }

        .admin-login-alert-success {
          background-color: #f0fdf4;
          color: #15803d;
          border: 1px solid #bbf7d0;
        }

        .admin-login-field {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .admin-login-label {
          font-size: 0.875rem;
          font-weight: 500;
          color: #171717;
        }

        .admin-login-input {
          padding: 0.75rem 1rem;
          border: 1px solid #e5e5e5;
          border-radius: 0.5rem;
          font-size: 0.875rem;
          background-color: #fafafa;
          color: #171717;
          transition: all 150ms ease-in-out;
        }

        .admin-login-input:focus {
          outline: none;
          border-color: #c62828;
          background-color: white;
          box-shadow: 0 0 0 3px rgba(198, 40, 40, 0.1);
        }

        .admin-login-input:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .admin-login-password-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .admin-login-input[type='password'],
        .admin-login-input[type='text'] {
          width: 100%;
          padding-right: 2.5rem;
        }

        .admin-login-password-toggle {
          position: absolute;
          right: 0.75rem;
          background: none;
          border: none;
          color: #737373;
          cursor: pointer;
          padding: 0.5rem;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: color 150ms ease-in-out;
        }

        .admin-login-password-toggle:hover:not(:disabled) {
          color: #171717;
        }

        .admin-login-password-toggle:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .admin-login-options {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.875rem;
        }

        .admin-login-checkbox {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          cursor: pointer;
          color: #737373;
        }

        .admin-login-checkbox input {
          cursor: pointer;
          accent-color: #c62828;
        }

        .admin-login-link {
          color: #c62828;
          text-decoration: none;
          transition: color 150ms ease-in-out;
        }

        .admin-login-link:hover {
          color: #991b1b;
          text-decoration: underline;
        }

        .admin-login-button {
          padding: 0.75rem 1rem;
          background-color: #c62828;
          color: white;
          border: none;
          border-radius: 0.5rem;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 150ms ease-in-out;
        }

        .admin-login-button:hover:not(:disabled) {
          background-color: #991b1b;
        }

        .admin-login-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .admin-login-footer {
          text-align: center;
          font-size: 0.875rem;
          color: #737373;
          border-top: 1px solid #e5e5e5;
          padding-top: 1rem;
          margin-top: 1rem;
        }

        @media (max-width: 768px) {
          .admin-login-wrapper {
            border: none;
            border-radius: 0;
            padding: 1.5rem 1rem;
          }

          .admin-login-container {
            background: white;
          }
        }
      `}</style>
    </div>
  )
}
