'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, Users, Calendar, MapPin, Loader, AlertCircle, Check, Edit } from 'lucide-react'
import Link from 'next/link'

interface Camp {
  id: string
  name: string
  description?: string
  venue: string
  address?: string
  city: string
  state?: string
  pincode?: string
  startDate: string
  endDate: string
  registrationCapacity: number
  status: string
  organizer?: string
  createdAt: string
  updatedAt: string
  image?: string
}

interface Registration {
  id: string
  memberId: string
  memberName: string
  email: string
  phoneNumber: string
  status: string
  createdAt: string
  attendedAt?: string
}

interface CampDetail {
  camp: Camp
  registrations: Registration[]
  registrationCount: number
}

export default function CampDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<CampDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [campStatus, setCampStatus] = useState('')

  useEffect(() => {
    const fetchCamp = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/admin/camps/${params.id}`)
        if (!response.ok) throw new Error('Failed to fetch camp')
        const data = await response.json()
        setData(data)
        setCampStatus(data.camp.status)
      } catch (error) {
        setMessage({
          type: 'error',
          text: error instanceof Error ? error.message : 'Failed to load camp',
        })
      } finally {
        setLoading(false)
      }
    }
    fetchCamp()
  }, [params.id])

  const handleStatusChange = async (newStatus: string) => {
    try {
      const response = await fetch(`/api/admin/camps/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) throw new Error('Failed to update camp')

      setCampStatus(newStatus)
      setData(prev => {
        if (!prev) return null
        return {
          ...prev,
          camp: { ...prev.camp, status: newStatus, updatedAt: new Date().toISOString() },
        }
      })

      setMessage({ type: 'success', text: 'Camp status updated' })
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'Failed to update camp',
      })
    }
  }

  const handleAttendance = async (registrationId: string, attended: boolean) => {
    try {
      const response = await fetch(`/api/admin/camps/${params.id}/attendance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registrationId, attended }),
      })

      if (!response.ok) throw new Error('Failed to update attendance')

      setData(prev => {
        if (!prev) return null
        return {
          ...prev,
          registrations: prev.registrations.map(r =>
            r.id === registrationId
              ? {
                  ...r,
                  status: attended ? 'ATTENDED' : 'REGISTERED',
                  attendedAt: attended ? new Date().toISOString() : undefined,
                }
              : r
          ),
        }
      })

      setMessage({ type: 'success', text: 'Attendance updated' })
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'Failed to update attendance',
      })
    }
  }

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
          <p>Camp not found</p>
        </div>
      </div>
    )
  }

  const { camp, registrations } = data
  const statusColor = {
    PUBLISHED: { bg: 'rgba(16, 185, 129, 0.1)', text: '#065f46' },
    DRAFT: { bg: 'rgba(107, 114, 128, 0.1)', text: '#374151' },
    CANCELLED: { bg: 'rgba(239, 68, 68, 0.1)', text: '#7f1d1d' },
    COMPLETED: { bg: 'rgba(59, 130, 246, 0.1)', text: '#1e40af' },
  }

  const getStatusColors = (status: string) => statusColor[status as keyof typeof statusColor] || statusColor.DRAFT

  return (
    <div className="admin-page">
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <Link
          href="/admin/camps"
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
          <ArrowLeft size={16} /> Back to Camps
        </Link>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
          <div>
            <h1 style={{ marginBottom: '0.5rem' }}>{camp.name}</h1>
            <p style={{ color: 'var(--admin-text-secondary)', fontSize: '0.875rem' }}>
              {camp.city} • {new Date(camp.startDate).toLocaleDateString()}
            </p>
          </div>
          <a
            href={`/admin/camps/${params.id}/edit`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 1rem',
              backgroundColor: '#3b82f6',
              color: 'white',
              borderRadius: '0.5rem',
              textDecoration: 'none',
              fontSize: '0.875rem',
              fontWeight: 600,
            }}
          >
            <Edit size={16} /> Edit Camp
          </a>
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
          {message.type === 'success' ? (
            <Check size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '2rem' }}>
        {/* Main Content */}
        <div>
          {/* Camp Information */}
          <div className="admin-card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1rem' }}>Camp Information</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.25rem' }}>
                  Venue
                </label>
                <p style={{ fontSize: '0.875rem' }}>{camp.venue}</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.25rem' }}>
                  Location
                </label>
                <p style={{ fontSize: '0.875rem' }}>
                  {camp.city}
                  {camp.state && `, ${camp.state}`}
                  {camp.pincode && ` - ${camp.pincode}`}
                </p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.25rem' }}>
                  Start Date
                </label>
                <p style={{ fontSize: '0.875rem' }}>{new Date(camp.startDate).toLocaleString()}</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.25rem' }}>
                  End Date
                </label>
                <p style={{ fontSize: '0.875rem' }}>{new Date(camp.endDate).toLocaleString()}</p>
              </div>
            </div>
            {camp.description && (
              <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--admin-border)' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Description
                </label>
                <p style={{ fontSize: '0.875rem', lineHeight: 1.5 }}>{camp.description}</p>
              </div>
            )}
          </div>

          {/* Registrations */}
          <div className="admin-card">
            <h2 style={{ marginBottom: '1rem' }}>Registrations ({registrations.length})</h2>
            {registrations.length > 0 ? (
              <div style={{ overflowX: 'auto' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Member Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Registration Date</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {registrations.map((reg) => (
                      <tr key={reg.id}>
                        <td style={{ fontWeight: 500 }}>{reg.memberName}</td>
                        <td style={{ fontSize: '0.875rem' }}>{reg.email}</td>
                        <td style={{ fontSize: '0.875rem' }}>{reg.phoneNumber}</td>
                        <td style={{ fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
                          {new Date(reg.createdAt).toLocaleDateString()}
                        </td>
                        <td>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '0.25rem 0.75rem',
                              backgroundColor:
                                reg.status === 'ATTENDED'
                                  ? 'rgba(16, 185, 129, 0.1)'
                                  : 'rgba(59, 130, 246, 0.1)',
                              color:
                                reg.status === 'ATTENDED'
                                  ? '#065f46'
                                  : '#1e40af',
                              borderRadius: '0.25rem',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                            }}
                          >
                            {reg.status}
                          </span>
                        </td>
                        <td>
                          {reg.status === 'REGISTERED' && (
                            <button
                              onClick={() => handleAttendance(reg.id, true)}
                              style={{
                                padding: '0.25rem 0.75rem',
                                backgroundColor: '#10b981',
                                color: 'white',
                                border: 'none',
                                borderRadius: '0.25rem',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Mark Attended
                            </button>
                          )}
                          {reg.status === 'ATTENDED' && (
                            <button
                              onClick={() => handleAttendance(reg.id, false)}
                              style={{
                                padding: '0.25rem 0.75rem',
                                backgroundColor: '#6b7280',
                                color: 'white',
                                border: 'none',
                                borderRadius: '0.25rem',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Unmark
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: 'var(--admin-text-secondary)', padding: '2rem' }}>
                No registrations yet
              </p>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Status Control */}
          <div className="admin-card" style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
              Status
            </label>
            <select
              value={campStatus}
              onChange={(e) => handleStatusChange(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid var(--admin-border)',
                borderRadius: '0.5rem',
                backgroundColor: 'var(--admin-surface)',
                color: 'var(--admin-text)',
                fontSize: '0.875rem',
                cursor: 'pointer',
                marginBottom: '0.75rem',
              }}
            >
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <div
              style={{
                padding: '0.5rem 0.75rem',
                backgroundColor: getStatusColors(campStatus).bg,
                color: getStatusColors(campStatus).text,
                borderRadius: '0.25rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                textAlign: 'center',
              }}
            >
              {campStatus}
            </div>
          </div>

          {/* Quick Stats */}
          <div className="admin-card">
            <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem' }}>Stats</h3>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Registrations</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{registrations.length}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>of {camp.registrationCapacity}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Attended</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#10b981' }}>
                  {registrations.filter(r => r.status === 'ATTENDED').length}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Availability</div>
                <div style={{ fontSize: '0.875rem' }}>
                  {Math.max(0, camp.registrationCapacity - registrations.length)} spots left
                </div>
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
