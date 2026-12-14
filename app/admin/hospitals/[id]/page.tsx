'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, Loader, AlertCircle, Check, Edit, Shield, AlertTriangle } from 'lucide-react'
import Link from 'next/link'

interface Hospital {
  id: string
  name: string
  registrationNumber?: string
  hospitalType?: string
  contactPerson?: string
  address: string
  city: string
  state: string
  pincode: string
  contactNumber: string
  email: string
  bloodServices?: string
  operatingHours?: string
  verified: boolean
  status: string
  createdAt: string
  updatedAt: string
}

export default function HospitalDetailPage({ params }: { params: { id: string } }) {
  const [hospital, setHospital] = useState<Hospital | null>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    const fetchHospital = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/admin/hospitals/${params.id}`)
        if (!response.ok) throw new Error('Failed to fetch hospital')
        const data = await response.json()
        setHospital(data)
      } catch (error) {
        setMessage({
          type: 'error',
          text: error instanceof Error ? error.message : 'Failed to load hospital',
        })
      } finally {
        setLoading(false)
      }
    }
    fetchHospital()
  }, [params.id])

  const handleStatusChange = async (newStatus: string) => {
    if (!hospital) return
    try {
      const response = await fetch(`/api/admin/hospitals/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) throw new Error('Failed to update status')

      setHospital(prev => prev ? { ...prev, status: newStatus } : null)
      setMessage({ type: 'success', text: 'Hospital status updated' })
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'Failed to update status',
      })
    }
  }

  const handleVerify = async (verified: boolean) => {
    if (!hospital) return
    try {
      const response = await fetch(`/api/admin/hospitals/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verified }),
      })

      if (!response.ok) throw new Error('Failed to update verification')

      setHospital(prev => prev ? { ...prev, verified } : null)
      setMessage({ type: 'success', text: `Hospital ${verified ? 'verified' : 'unverified'}` })
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'Failed to update verification',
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

  if (!hospital) {
    return (
      <div className="admin-page">
        <div style={{ padding: '2rem', textAlign: 'center', color: '#7f1d1d' }}>
          <AlertCircle size={40} style={{ margin: '0 auto 1rem' }} />
          <p>Hospital not found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-page">
      <div style={{ marginBottom: '1.5rem' }}>
        <Link
          href="/admin/hospitals"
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
          <ArrowLeft size={16} /> Back to Hospitals
        </Link>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
          <div>
            <h1 style={{ marginBottom: '0.5rem' }}>{hospital.name}</h1>
            <p style={{ color: 'var(--admin-text-secondary)', fontSize: '0.875rem' }}>
              {hospital.hospitalType || 'Hospital'} • {hospital.city}, {hospital.state}
            </p>
          </div>
          <a
            href={`/admin/hospitals/${params.id}/edit`}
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
            <Edit size={16} /> Edit Hospital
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
        <div>
          {/* General Information */}
          <div className="admin-card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1rem' }}>General Information</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Hospital Name
                </label>
                <p style={{ fontSize: '0.875rem' }}>{hospital.name}</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Type
                </label>
                <p style={{ fontSize: '0.875rem' }}>{hospital.hospitalType || 'N/A'}</p>
              </div>
              {hospital.registrationNumber && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                    Registration Number
                  </label>
                  <p style={{ fontSize: '0.875rem' }}>{hospital.registrationNumber}</p>
                </div>
              )}
              {hospital.contactPerson && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                    Contact Person
                  </label>
                  <p style={{ fontSize: '0.875rem' }}>{hospital.contactPerson}</p>
                </div>
              )}
            </div>
          </div>

          {/* Contact Information */}
          <div className="admin-card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1rem' }}>Contact Information</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Phone
                </label>
                <a href={`tel:${hospital.contactNumber}`} style={{ fontSize: '0.875rem', color: '#3b82f6' }}>
                  {hospital.contactNumber}
                </a>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Email
                </label>
                <a href={`mailto:${hospital.email}`} style={{ fontSize: '0.875rem', color: '#3b82f6' }}>
                  {hospital.email}
                </a>
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="admin-card">
            <h2 style={{ marginBottom: '1rem' }}>Location</h2>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Address
                </label>
                <p style={{ fontSize: '0.875rem', lineHeight: 1.5 }}>{hospital.address}</p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                    City
                  </label>
                  <p style={{ fontSize: '0.875rem' }}>{hospital.city}</p>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                    State
                  </label>
                  <p style={{ fontSize: '0.875rem' }}>{hospital.state}</p>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                    PIN Code
                  </label>
                  <p style={{ fontSize: '0.875rem' }}>{hospital.pincode}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Status Control */}
          <div className="admin-card" style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.75rem' }}>
              Account Status
            </label>
            <select
              value={hospital.status}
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
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            <div
              style={{
                padding: '0.5rem 0.75rem',
                backgroundColor: hospital.status === 'ACTIVE' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(107, 114, 128, 0.1)',
                color: hospital.status === 'ACTIVE' ? '#065f46' : '#374151',
                borderRadius: '0.25rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                textAlign: 'center',
              }}
            >
              {hospital.status}
            </div>
          </div>

          {/* Verification Control */}
          <div className="admin-card" style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '1rem' }}>
              <Shield size={14} style={{ display: 'inline', marginRight: '0.5rem', verticalAlign: 'middle' }} /> Verification Status
            </label>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              <button
                onClick={() => handleVerify(true)}
                style={{
                  padding: '0.5rem',
                  backgroundColor: hospital.verified ? '#10b981' : 'var(--admin-border)',
                  color: hospital.verified ? 'white' : 'var(--admin-text)',
                  border: 'none',
                  borderRadius: '0.25rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                ✓ Verify
              </button>
              <button
                onClick={() => handleVerify(false)}
                style={{
                  padding: '0.5rem',
                  backgroundColor: !hospital.verified ? '#6b7280' : 'var(--admin-border)',
                  color: !hospital.verified ? 'white' : 'var(--admin-text)',
                  border: 'none',
                  borderRadius: '0.25rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                ✗ Unverify
              </button>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="admin-card">
            <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem' }}>Stats</h3>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Created</div>
                <div style={{ fontSize: '0.875rem' }}>
                  {new Date(hospital.createdAt).toLocaleDateString()}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Last Updated</div>
                <div style={{ fontSize: '0.875rem' }}>
                  {new Date(hospital.updatedAt).toLocaleDateString()}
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
