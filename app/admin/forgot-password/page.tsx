'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function AdminForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // In a real implementation, this would send a password reset email
      setSubmitted(true)
    } catch (err) {
      setError('Failed to send reset email. Please try again.')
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

        {submitted ? (
          <div className="admin-login-form">
            <div className="admin-login-title">
              <h2>Check Your Email</h2>
              <p>Password reset instructions sent</p>
            </div>

            <div className="admin-login-alert admin-login-alert-success">
              <span>✓</span>
              <span>If an admin account exists for {email}, you'll receive password reset instructions shortly.</span>
            </div>

            <div className="admin-login-footer">
              <p>
                Remember your password?{' '}
                <Link href="/admin/login" className="admin-login-link">
                  Back to login
                </Link>
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="admin-login-form">
            <div className="admin-login-title">
              <h2>Reset Your Password</h2>
              <p>Enter your admin email address</p>
            </div>

            {error && (
              <div className="admin-login-alert admin-login-alert-error">
                <span>⚠️</span>
                <span>{error}</span>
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

            <button
              type="submit"
              className="admin-login-button"
              disabled={loading || !email}
            >
              {loading ? 'Sending...' : 'Send Reset Email'}
            </button>

            <div className="admin-login-footer">
              <p>
                Remember your password?{' '}
                <Link href="/admin/login" className="admin-login-link">
                  Back to login
                </Link>
              </p>
            </div>
          </form>
        )}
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

        .admin-login-alert-success {
          background-color: #f0fdf4;
          color: #15803d;
          border: 1px solid #bbf7d0;
        }

        .admin-login-alert-error {
          background-color: #fef2f2;
          color: #991b1b;
          border: 1px solid #fecaca;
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

        .admin-login-link {
          color: #c62828;
          text-decoration: none;
          transition: color 150ms ease-in-out;
        }

        .admin-login-link:hover {
          color: #991b1b;
          text-decoration: underline;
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
