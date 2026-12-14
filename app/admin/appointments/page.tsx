'use server'

import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

export default async function AppointmentsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    redirect('/admin-register')
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>Appointments</h1>
        <p>Manage donation appointments</p>
      </div>

      <div
        style={{
          padding: '2rem',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderRadius: '0.5rem',
          borderLeft: '4px solid #3b82f6',
        }}
      >
        <h3 style={{ marginBottom: '0.5rem', color: '#1e40af', fontWeight: 600 }}>Coming Soon</h3>
        <p style={{ color: '#1e40af', fontSize: '0.875rem' }}>
          The appointments feature is under development. Database tables are being created.
        </p>
      </div>
    </div>
  )
}
