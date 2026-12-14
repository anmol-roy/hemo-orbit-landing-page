'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, Loader, AlertCircle, AlertTriangle } from 'lucide-react'
import Link from 'next/link'

interface EmergencyDetails {
  request: {
    id: string
    patientName: string
    bloodGroup: string
    units: number
    urgency: string
    hospitalName: string
    hospitalAddress: string
    state: string
    city: string
    pincode: string
    requiredDate: string
    contactPhone: string
    message?: string
    status: string
    createdAt: string
  }
  stats: {
    respondedDonors: number
    pendingResponses: number
  }
}

export default function EmergencyDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<EmergencyDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/admin/emergency/${params.id}`)
        if (!response.ok) throw new Error('Failed to fetch emergency data')
        const emergencyData = await response.json()
        setData(emergencyData)
      } catch (error) {
        setMessage({
          type: 'error',
          text: error instanceof Error ? error.message : 'Failed to load emergency data',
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
          <p>Emergency request not found</p>
        </div>
      </div>
    )
  }

  const { request, stats } = data

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'CRITICAL':
        return '#dc2626'
      case 'URGENT':
        return '#f59e0b'
      case 'NORMAL':
        return '#10b981'
      default:
        return '#6b7280'
    }
  }

  const getUrgencyBgColor = (urgency: string) => {
    switch (urgency) {
      case 'CRITICAL':
        return 'rgba(220, 38, 38, 0.1)'
      case 'URGENT':
        return 'rgba(245, 158, 11, 0.1)'
      case 'NORMAL':
        return 'rgba(16, 185, 129, 0.1)'
      default:
        return 'rgba(107, 114, 128, 0.1)'
    }
  }

  return (
    <div className="admin-page">
      <div style={{ marginBottom: '1.5rem' }}>
        <Link
          href="/admin/emergency"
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
          <ArrowLeft size={16} /> Back to Emergency
        </Link>
        <div style={{ display: 'flex', alignItems: 'start', gap: '1rem', marginBottom: '1rem' }}>
          <AlertTriangle size={32} color={getUrgencyColor(request.urgency)} style={{ marginTop: '0.25rem' }} />
          <div>
            <h1 style={{ marginBottom: '0.5rem' }}>{request.hospitalName}</h1>
            <p style={{ color: 'var(--admin-text-secondary)', fontSize: '0.875rem' }}>
              {request.bloodGroup} • {request.units} units • {request.city}, {request.state}
            </p>
          </div>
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
          {/* Request Details */}
          <div className="admin-card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1rem' }}>Request Details</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Request ID
                </label>
                <p style={{ fontSize: '0.875rem', fontFamily: 'monospace' }}>{request.id}</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Patient Name
                </label>
                <p style={{ fontSize: '0.875rem' }}>{request.patientName}</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Blood Group
                </label>
                <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#dc2626' }}>{request.bloodGroup}</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Units Required
                </label>
                <p style={{ fontSize: '0.875rem' }}>{request.units} units</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Required Date
                </label>
                <p style={{ fontSize: '0.875rem' }}>{new Date(request.requiredDate).toLocaleDateString()}</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Request Created
                </label>
                <p style={{ fontSize: '0.875rem' }}>{new Date(request.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
            {request.message && (
              <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--admin-border)' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Additional Notes
                </label>
                <p style={{ fontSize: '0.875rem', lineHeight: 1.5 }}>{request.message}</p>
              </div>
            )}
          </div>

          {/* Hospital Information */}
          <div className="admin-card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1rem' }}>Hospital Information</h2>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Hospital Name
                </label>
                <p style={{ fontSize: '0.875rem' }}>{request.hospitalName}</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Hospital Address
                </label>
                <p style={{ fontSize: '0.875rem', lineHeight: 1.5 }}>{request.hospitalAddress}</p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                    City
                  </label>
                  <p style={{ fontSize: '0.875rem' }}>{request.city}</p>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                    State
                  </label>
                  <p style={{ fontSize: '0.875rem' }}>{request.state}</p>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                    PIN Code
                  </label>
                  <p style={{ fontSize: '0.875rem' }}>{request.pincode}</p>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Contact Phone
                </label>
                <a href={`tel:${request.contactPhone}`} style={{ fontSize: '0.875rem', color: '#3b82f6', textDecoration: 'none' }}>
                  {request.contactPhone}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Urgency Status */}
          <div className="admin-card" style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.75rem' }}>
              Urgency Level
            </label>
            <div
              style={{
                padding: '0.75rem',
                backgroundColor: getUrgencyBgColor(request.urgency),
                color: getUrgencyColor(request.urgency),
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                fontWeight: 700,
                textAlign: 'center',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              {request.urgency}
            </div>
          </div>

          {/* Request Status */}
          <div className="admin-card" style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.75rem' }}>
              Status
            </label>
            <div
              style={{
                padding: '0.5rem 0.75rem',
                backgroundColor: request.status === 'PENDING' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                color: request.status === 'PENDING' ? '#1e40af' : '#065f46',
                borderRadius: '0.25rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                textAlign: 'center',
              }}
            >
              {request.status}
            </div>
          </div>

          {/* Donor Response Stats */}
          <div className="admin-card">
            <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem' }}>Donor Responses</h3>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Responded
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#10b981' }}>
                  {stats.respondedDonors}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Pending Response
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f59e0b' }}>
                  {stats.pendingResponses}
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
