'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, Loader, AlertCircle, ChevronRight } from 'lucide-react'
import Link from 'next/link'

interface RecipientDetails {
  user: {
    id: string
    name: string
    email: string
    phoneNumber: string
    bloodGroup: string
    city: string
    state: string
    pincode: string
    createdAt: string
    onboardingComplete: boolean
  }
  requests: Array<{
    id: string
    bloodGroup: string
    units: number
    hospitalName: string
    city: string
    status: string
    urgency: string
    createdAt: string
  }>
  stats: {
    totalRequests: number
    activeRequests: number
    fulfilledRequests: number
  }
}

export default function RecipientDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<RecipientDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/admin/recipients/${params.id}`)
        if (!response.ok) throw new Error('Failed to fetch recipient data')
        const recipientData = await response.json()
        setData(recipientData)
      } catch (error) {
        setMessage({
          type: 'error',
          text: error instanceof Error ? error.message : 'Failed to load recipient data',
        })
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [params.id])

  if (loading) {
    return (
      <div className="admin-page">
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
          <Loader size={32} style={{ animation: 'spin 1s linear infinite' }} />
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="admin-page">
        <div style={{ padding: '2rem', textAlign: 'center', color: '#7f1d1d' }}>
          <AlertCircle size={40} style={{ margin: '0 auto 1rem' }} />
          <p>Recipient not found</p>
        </div>
      </div>
    )
  }

  const { user, requests, stats } = data

  return (
    <div className="admin-page">
      <div style={{ marginBottom: '1.5rem' }}>
        <Link
          href="/admin/recipients"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            color: '#3b82f6',
            textDecoration: 'none',
            marginBottom: '1rem',
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          <ArrowLeft size={16} /> Back to Recipients
        </Link>
        <div>
          <h1 style={{ marginBottom: '0.5rem' }}>{user.name}</h1>
          <p style={{ color: 'var(--admin-text-secondary)', fontSize: '0.875rem' }}>
            {user.email} • {user.city}, {user.state}
          </p>
        </div>
      </div>

      {message && (
        <div
          style={{
            padding: '1rem',
            marginBottom: '1.5rem',
            borderRadius: '0.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            backgroundColor:
              message.type === 'success'
                ? 'rgba(16, 185, 129, 0.1)'
                : 'rgba(239, 68, 68, 0.1)',
            color: message.type === 'success' ? '#065f46' : '#7f1d1d',
            border: `1px solid ${message.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
          }}
        >
          {message.type === 'error' && <AlertCircle size={18} />}
          <span>{message.text}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '2rem' }}>
        <div>
          {/* Personal Information */}
          <div className="admin-card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1rem' }}>Personal Information</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Full Name
                </label>
                <p style={{ fontSize: '0.875rem' }}>{user.name}</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Email
                </label>
                <a href={`mailto:${user.email}`} style={{ fontSize: '0.875rem', color: '#3b82f6', textDecoration: 'none' }}>
                  {user.email}
                </a>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Phone Number
                </label>
                <a href={`tel:${user.phoneNumber}`} style={{ fontSize: '0.875rem', color: '#3b82f6', textDecoration: 'none' }}>
                  {user.phoneNumber}
                </a>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Blood Group
                </label>
                <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#dc2626' }}>{user.bloodGroup || 'Not specified'}</p>
              </div>
            </div>
          </div>

          {/* Location Information */}
          <div className="admin-card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1rem' }}>Location</h2>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  City
                </label>
                <p style={{ fontSize: '0.875rem' }}>{user.city}</p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                    State
                  </label>
                  <p style={{ fontSize: '0.875rem' }}>{user.state}</p>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                    PIN Code
                  </label>
                  <p style={{ fontSize: '0.875rem' }}>{user.pincode}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Blood Requests */}
          <div className="admin-card">
            <h2 style={{ marginBottom: '1rem' }}>Blood Requests ({requests.length})</h2>
            {requests.length > 0 ? (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--admin-border)' }}>
                      <th style={{ textAlign: 'left', padding: '0.75rem 0', fontWeight: 600 }}>Request ID</th>
                      <th style={{ textAlign: 'left', padding: '0.75rem 0', fontWeight: 600 }}>Blood</th>
                      <th style={{ textAlign: 'left', padding: '0.75rem 0', fontWeight: 600 }}>Units</th>
                      <th style={{ textAlign: 'left', padding: '0.75rem 0', fontWeight: 600 }}>Status</th>
                      <th style={{ textAlign: 'left', padding: '0.75rem 0', fontWeight: 600 }}>Urgency</th>
                      <th style={{ textAlign: 'left', padding: '0.75rem 0', fontWeight: 600 }}>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((req) => (
                      <tr key={req.id} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                        <td style={{ padding: '0.75rem 0', fontFamily: 'monospace', fontSize: '0.75rem' }}>
                          {req.id.substring(0, 8)}
                        </td>
                        <td style={{ padding: '0.75rem 0', fontWeight: 600, color: '#dc2626' }}>{req.bloodGroup}</td>
                        <td style={{ padding: '0.75rem 0' }}>{req.units}</td>
                        <td style={{ padding: '0.75rem 0' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '0.25rem 0.5rem',
                              backgroundColor: req.status === 'FULFILLED' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(107, 114, 128, 0.1)',
                              color: req.status === 'FULFILLED' ? '#065f46' : '#374151',
                              borderRadius: '0.25rem',
                              fontSize: '0.75rem',
                              fontWeight: 500,
                            }}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 0' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '0.25rem 0.5rem',
                              backgroundColor: req.urgency === 'CRITICAL' ? 'rgba(220, 38, 38, 0.1)' : req.urgency === 'URGENT' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                              color: req.urgency === 'CRITICAL' ? '#7f1d1d' : req.urgency === 'URGENT' ? '#78350f' : '#065f46',
                              borderRadius: '0.25rem',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                            }}
                          >
                            {req.urgency}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 0' }}>{new Date(req.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ color: 'var(--admin-text-secondary)', textAlign: 'center', padding: '2rem 0' }}>
                No requests yet
              </p>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Account Status */}
          <div className="admin-card" style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.75rem' }}>
              Account Status
            </label>
            <div
              style={{
                padding: '0.5rem 0.75rem',
                backgroundColor: user.onboardingComplete ? 'rgba(16, 185, 129, 0.1)' : 'rgba(107, 114, 128, 0.1)',
                color: user.onboardingComplete ? '#065f46' : '#374151',
                borderRadius: '0.25rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                textAlign: 'center',
              }}
            >
              {user.onboardingComplete ? 'ACTIVE' : 'INACTIVE'}
            </div>
          </div>

          {/* Quick Stats */}
          <div className="admin-card" style={{ marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem' }}>Request Stats</h3>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Total Requests</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#dc2626' }}>{stats.totalRequests}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Active Requests</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#f59e0b' }}>{stats.activeRequests}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Fulfilled</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#10b981' }}>{stats.fulfilledRequests}</div>
              </div>
            </div>
          </div>

          {/* Join Date */}
          <div className="admin-card">
            <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem' }}>Account Info</h3>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>Joined</div>
              <div style={{ fontSize: '0.875rem' }}>
                {new Date(user.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  )
}
