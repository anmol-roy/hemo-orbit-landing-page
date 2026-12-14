import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import Link from 'next/link'
import { Shield, Users } from 'lucide-react'

export const metadata = { title: 'Login | Hemo Orbit' }

export default async function AuthSelectorPage() {
  // If already logged in, redirect based on role
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user) {
    redirect(session.user.role === 'ADMIN' ? '/admin' : '/dashboard')
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--background)',
        padding: '2rem',
      }}
    >
      <div
        style={{
          maxWidth: '600px',
          width: '100%',
        }}
      >
        <div style={{ marginBottom: '3rem', textAlign: 'center' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--foreground)' }}>
            Hemo Orbit
          </h1>
          <p style={{ fontSize: '1rem', color: 'var(--muted-foreground)' }}>
            Blood Donation Network
          </p>
        </div>

        <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--foreground)' }}>
            Choose Your Account Type
          </h2>
          <p style={{ color: 'var(--muted-foreground)' }}>
            Select how you&apos;d like to access the platform
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '1.5rem',
            marginBottom: '2rem',
          }}
        >
          {/* Member Login */}
          <Link
            href="/login"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2rem',
              borderRadius: '1rem',
              border: '2px solid var(--border)',
              backgroundColor: 'var(--card)',
              textDecoration: 'none',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--primary)'
              e.currentTarget.style.backgroundColor = 'rgba(153, 27, 27, 0.05)'
              e.currentTarget.style.transform = 'translateY(-4px)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border)'
              e.currentTarget.style.backgroundColor = 'var(--card)'
              e.currentTarget.style.transform = 'translateY(0)'
            }}
          >
            <Users size={48} style={{ color: 'var(--primary)', marginBottom: '1rem' }} />
            <h3 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--foreground)' }}>
              Member
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--muted-foreground)', textAlign: 'center' }}>
              Request blood, donate, or manage your profile
            </p>
          </Link>

          {/* Admin Login */}
          <Link
            href="/admin-login"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2rem',
              borderRadius: '1rem',
              border: '2px solid var(--border)',
              backgroundColor: 'var(--card)',
              textDecoration: 'none',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--primary)'
              e.currentTarget.style.backgroundColor = 'rgba(153, 27, 27, 0.05)'
              e.currentTarget.style.transform = 'translateY(-4px)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border)'
              e.currentTarget.style.backgroundColor = 'var(--card)'
              e.currentTarget.style.transform = 'translateY(0)'
            }}
          >
            <Shield size={48} style={{ color: 'var(--primary)', marginBottom: '1rem' }} />
            <h3 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--foreground)' }}>
              Administrator
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--muted-foreground)', textAlign: 'center' }}>
              Manage platform, members, and operations
            </p>
          </Link>
        </div>

        <div
          style={{
            padding: '1.5rem',
            borderRadius: '0.75rem',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            borderLeft: '4px solid var(--primary)',
          }}
        >
          <p style={{ fontSize: '0.875rem', color: 'var(--foreground)', marginBottom: '0.5rem' }}>
            <strong>New to Hemo Orbit?</strong>
          </p>
          <p style={{ fontSize: '0.875rem', color: 'var(--muted-foreground)', marginBottom: '1rem' }}>
            Members can register at <Link href="/register" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>registration page</Link>.
            Admins should contact your system administrator.
          </p>
          <p style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>
            Admin registration is available at <Link href="/admin-register" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>admin-register</Link> with the appropriate code.
          </p>
        </div>
      </div>
    </div>
  )
}
