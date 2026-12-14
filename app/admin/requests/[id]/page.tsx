'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, Loader, AlertCircle, Check, X, CheckCircle } from 'lucide-react'
import Link from 'next/link'

interface RequestDetail {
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
  donors: Array<{
    id: string
    donorUserId: string
    donorName: string
    donorCity: string
    donorState: string
    status: string
    responseMessage?: string
    createdAt: string
  }>
}

export default function RequestDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<RequestDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [verifying, setVerifying] = useState<string | null>(null)
  const [fulfilling, setFulfilling] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/admin/requests/${params.id}`)
        if (!response.ok) throw new Error('Failed to fetch request details')
        const requestData = await response.json()
        setData(requestData)
      } catch (error) {
        setMessage({
          type: 'error',
          text: error instanceof Error ? error.message : 'Failed to load request',
        })
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [params.id])

  const handleVerifyDonor = async (donorUserId: string) => {
    try {
      setVerifying(donorUserId)
      const response = await fetch(`/api/admin/requests/${params.id}/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', donorUserId }),
      })

      if (!response.ok) throw new Error('Failed to verify donor')

      const result = await response.json()
      setMessage({ type: 'success', text: result.message })

      // Update local state
      setData((prev) =>
        prev
          ? {
              ...prev,
              donors: prev.donors.map((d) =>
                d.donorUserId === donorUserId ? { ...d, status: 'ACCEPTED' } : d
              ),
            }
          : null
      )
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to verify donor',
      })
    } finally {
      setVerifying(null)
    }
  }

  const handleFulfillRequest = async () => {
    try {
      setFulfilling(true)
      const response = await fetch(`/api/admin/requests/${params.id}/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'fulfill' }),
      })

      if (!response.ok) throw new Error('Failed to fulfill request')

      const result = await response.json()
      setMessage({ type: 'success', text: result.message })

      // Update local state
      setData((prev) =>
        prev
          ? {
              ...prev,
              request: { ...prev.request, status: 'FULFILLED' },
            }
          : null
      )
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to fulfill request',
      })
    } finally {
      setFulfilling(false)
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
          <p>Request not found</p>
        </div>
      </div>
    )
  }

  const { request, donors } = data

  return (
    <div className="admin-page">
      <div style={{ marginBottom: '1.5rem' }}>
        <Link
          href="/admin/requests"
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
          <ArrowLeft size={16} /> Back to Requests
        </Link>
        <div>
          <h1 style={{ marginBottom: '0.5rem' }}>Blood Request: {request.patientName}</h1>
          <p style={{ color: 'var(--admin-text-secondary)', fontSize: '0.875rem' }}>
            {request.bloodGroup} • {request.units} units • {request.hospitalName}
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
          {/* Request Details */}
          <div className="admin-card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1rem' }}>Request Details</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem' }}>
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
            </div>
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
                  Address
                </label>
                <p style={{ fontSize: '0.875rem', lineHeight: 1.5 }}>{request.hospitalAddress}</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Contact
                </label>
                <a href={`tel:${request.contactPhone}`} style={{ fontSize: '0.875rem', color: '#3b82f6' }}>
                  {request.contactPhone}
                </a>
              </div>
            </div>
          </div>

          {/* Donor Responses */}
          <div className="admin-card">
            <h2 style={{ marginBottom: '1rem' }}>Donor Responses ({donors.length})</h2>
            {donors.length > 0 ? (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {donors.map((donor) => (
                  <div
                    key={donor.id}
                    style={{
                      padding: '1rem',
                      border: '1px solid var(--admin-border)',
                      borderRadius: '0.5rem',
                      backgroundColor: 'var(--admin-background)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{donor.donorName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>
                          {donor.donorCity}, {donor.donorState}
                        </div>
                      </div>
                      <span
                        style={{
                          padding: '0.25rem 0.75rem',
                          borderRadius: '0.25rem',
                          backgroundColor:
                            donor.status === 'ACCEPTED'
                              ? 'rgba(16, 185, 129, 0.1)'
                              : donor.status === 'DECLINED'
                              ? 'rgba(239, 68, 68, 0.1)'
                              : 'rgba(217, 119, 6, 0.1)',
                          color:
                            donor.status === 'ACCEPTED'
                              ? '#065f46'
                              : donor.status === 'DECLINED'
                              ? '#7f1d1d'
                              : '#78350f',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                        }}
                      >
                        {donor.status}
                      </span>
                    </div>

                    {donor.responseMessage && (
                      <div style={{ marginBottom: '1rem' }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.25rem' }}>
                          Message:
                        </div>
                        <p style={{ fontSize: '0.875rem', color: 'var(--admin-text)' }}>{donor.responseMessage}</p>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      {donor.status === 'PENDING' && (
                        <button
                          onClick={() => handleVerifyDonor(donor.donorUserId)}
                          disabled={verifying === donor.donorUserId}
                          style={{
                            padding: '0.5rem 1rem',
                            backgroundColor: verifying === donor.donorUserId ? '#d1d5db' : '#10b981',
                            color: 'white',
                            border: 'none',
                            borderRadius: '0.5rem',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            cursor: verifying === donor.donorUserId ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                          }}
                        >
                          {verifying === donor.donorUserId ? (
                            <Loader size={14} style={{ animation: 'spin 1s linear infinite' }} />
                          ) : (
                            <Check size={14} />
                          )}
                          Verify & Accept
                        </button>
                      )}
                      {donor.status === 'ACCEPTED' && (
                        <span
                          style={{
                            padding: '0.5rem 1rem',
                            backgroundColor: 'rgba(16, 185, 129, 0.1)',
                            color: '#065f46',
                            borderRadius: '0.5rem',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                          }}
                        >
                          <CheckCircle size={14} />
                          Verified
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>
                      Responded: {new Date(donor.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--admin-text-secondary)', textAlign: 'center', padding: '2rem 0' }}>
                No donor responses yet
              </p>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Status Control */}
          <div className="admin-card" style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.75rem' }}>
              Request Status
            </label>
            <div
              style={{
                padding: '0.5rem 0.75rem',
                backgroundColor:
                  request.status === 'FULFILLED'
                    ? 'rgba(16, 185, 129, 0.1)'
                    : request.status === 'PENDING'
                    ? 'rgba(217, 119, 6, 0.1)'
                    : 'rgba(239, 68, 68, 0.1)',
                color:
                  request.status === 'FULFILLED'
                    ? '#065f46'
                    : request.status === 'PENDING'
                    ? '#78350f'
                    : '#7f1d1d',
                borderRadius: '0.25rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                textAlign: 'center',
                marginBottom: '0.75rem',
              }}
            >
              {request.status}
            </div>

            {request.status === 'PENDING' && donors.some((d) => d.status === 'ACCEPTED') && (
              <button
                onClick={handleFulfillRequest}
                disabled={fulfilling}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  backgroundColor: fulfilling ? '#d1d5db' : '#3b82f6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  cursor: fulfilling ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                }}
              >
                {fulfilling ? (
                  <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} />
                ) : (
                  <CheckCircle size={16} />
                )}
                Mark as Fulfilled
              </button>
            )}
          </div>

          {/* Urgency */}
          <div className="admin-card" style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
              Urgency
            </label>
            <div
              style={{
                padding: '0.5rem 0.75rem',
                backgroundColor:
                  request.urgency === 'CRITICAL'
                    ? 'rgba(220, 38, 38, 0.1)'
                    : request.urgency === 'URGENT'
                    ? 'rgba(217, 119, 6, 0.1)'
                    : 'rgba(16, 185, 129, 0.1)',
                color:
                  request.urgency === 'CRITICAL'
                    ? '#7f1d1d'
                    : request.urgency === 'URGENT'
                    ? '#78350f'
                    : '#065f46',
                borderRadius: '0.25rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                textAlign: 'center',
                textTransform: 'uppercase',
              }}
            >
              {request.urgency}
            </div>
          </div>

          {/* Donor Responses Summary */}
          <div className="admin-card">
            <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem' }}>Response Summary</h3>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Total Responses</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{donors.length}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Verified</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#10b981' }}>
                  {donors.filter((d) => d.status === 'ACCEPTED').length}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Declined</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#ef4444' }}>
                  {donors.filter((d) => d.status === 'DECLINED').length}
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
