import { desc, eq, ilike, and, or } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Search, ChevronRight, Building2, Plus, Shield, AlertCircle } from 'lucide-react'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { hospitalRecords } from '@/lib/db/schema'

export const metadata = { title: 'Hospitals | Admin Dashboard | Hemo Orbit' }

export default async function HospitalsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; city?: string; state?: string; status?: string; verified?: string; type?: string }>
}) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') redirect('/login')

  const params = await searchParams
  const search = params.search || ''
  const city = params.city || ''
  const state = params.state || ''
  const status = params.status || 'all'
  const verified = params.verified || 'all'
  const type = params.type || 'all'

  let hospitals: any[] = []

  try {
    const conditions: any[] = []

    if (search) {
      conditions.push(
        or(
          ilike(hospitalRecords.name, `%${search}%`),
          ilike(hospitalRecords.pincode, `%${search}%`)
        )
      )
    }
    if (city) conditions.push(ilike(hospitalRecords.city, `%${city}%`))
    if (state) conditions.push(ilike(hospitalRecords.state, `%${state}%`))
    if (status !== 'all') conditions.push(eq(hospitalRecords.status, status))
    if (verified !== 'all') conditions.push(eq(hospitalRecords.verified, verified === 'true'))
    if (type !== 'all') conditions.push(eq(hospitalRecords.hospitalType, type))

    hospitals = await db
      .select()
      .from(hospitalRecords)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(hospitalRecords.updatedAt))
      .limit(100)
  } catch (error) {
    console.error('Error fetching hospitals:', error)
  }

  const allHospitals = await db.select().from(hospitalRecords)
  const stats = {
    total: hospitals.length,
    active: hospitals.filter(h => h.status === 'ACTIVE').length,
    inactive: hospitals.filter(h => h.status === 'INACTIVE').length,
    verified: hospitals.filter(h => h.verified).length,
  }

  const getStatusColor = (status: string) => {
    return status === 'ACTIVE'
      ? { bg: 'rgba(16, 185, 129, 0.1)', text: '#065f46' }
      : { bg: 'rgba(107, 114, 128, 0.1)', text: '#374151' }
  }

  return (
    <div className="admin-page">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
        }}
      >
        <div className="admin-page-header">
          <h1>Hospital Management</h1>
          <p>Manage registered hospitals and blood collection centres</p>
        </div>
        <a
          href="/admin/hospitals/create"
          className="admin-btn admin-btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}
        >
          <Plus size={18} /> Add Hospital
        </a>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="stat-label">Total Hospitals</div>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">Active</div>
          <div className="stat-value" style={{ color: '#10b981' }}>{stats.active}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">Inactive</div>
          <div className="stat-value" style={{ color: '#6b7280' }}>{stats.inactive}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">Verified</div>
          <div className="stat-value" style={{ color: '#3b82f6' }}>{stats.verified}</div>
        </div>
      </div>

      <div className="admin-filters" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            placeholder="Search name or PIN..."
            defaultValue={search}
            style={{
              width: '100%',
              padding: '0.5rem 1rem 0.5rem 2.5rem',
              border: '1px solid var(--admin-border)',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
            }}
          />
          <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
        </div>
        <input
          type="text"
          placeholder="City..."
          defaultValue={city}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid var(--admin-border)',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
          }}
        />
        <input
          type="text"
          placeholder="State..."
          defaultValue={state}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid var(--admin-border)',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
          }}
        />
        <select
          defaultValue={status}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid var(--admin-border)',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            cursor: 'pointer',
            backgroundColor: 'var(--admin-surface)',
          }}
        >
          <option value="all">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
        <select
          defaultValue={verified}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid var(--admin-border)',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            cursor: 'pointer',
            backgroundColor: 'var(--admin-surface)',
          }}
        >
          <option value="all">All Verification</option>
          <option value="true">Verified</option>
          <option value="false">Unverified</option>
        </select>
        <select
          defaultValue={type}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid var(--admin-border)',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            cursor: 'pointer',
            backgroundColor: 'var(--admin-surface)',
          }}
        >
          <option value="all">All Types</option>
          <option value="GOVERNMENT">Government</option>
          <option value="PRIVATE">Private</option>
          <option value="NGO">NGO</option>
          <option value="TRUST">Trust</option>
        </select>
      </div>

      <div className="admin-table-container">
        {hospitals.length > 0 ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Hospital Name</th>
                <th>Type</th>
                <th>City</th>
                <th>State</th>
                <th>Contact</th>
                <th>Verified</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {hospitals.map((hospital) => {
                const statusColor = getStatusColor(hospital.status)
                return (
                  <tr key={hospital.id}>
                    <td style={{ fontWeight: 500 }}>{hospital.name}</td>
                    <td style={{ fontSize: '0.875rem' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '0.25rem 0.75rem',
                          backgroundColor: 'rgba(59, 130, 246, 0.1)',
                          color: '#1e40af',
                          borderRadius: '0.25rem',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                        }}
                      >
                        {hospital.hospitalType || 'N/A'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.875rem' }}>{hospital.city}</td>
                    <td style={{ fontSize: '0.875rem' }}>{hospital.state}</td>
                    <td style={{ fontSize: '0.875rem' }}>
                      <a href={`mailto:${hospital.email}`} style={{ color: '#3b82f6', textDecoration: 'none' }}>
                        {hospital.contactNumber}
                      </a>
                    </td>
                    <td>
                      {hospital.verified ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#10b981', fontSize: '0.875rem' }}>
                          <Shield size={14} /> Verified
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#f59e0b', fontSize: '0.875rem' }}>
                          <AlertCircle size={14} /> Pending
                        </div>
                      )}
                    </td>
                    <td>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '0.25rem 0.75rem',
                          backgroundColor: statusColor.bg,
                          color: statusColor.text,
                          borderRadius: '0.25rem',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                        }}
                      >
                        {hospital.status}
                      </span>
                    </td>
                    <td>
                      <a
                        href={`/admin/hospitals/${hospital.id}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          color: '#3b82f6',
                          fontSize: '0.875rem',
                          textDecoration: 'none',
                        }}
                      >
                        View <ChevronRight size={14} />
                      </a>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-secondary)' }}>
            <Building2 size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
            <p>No hospitals found</p>
          </div>
        )}
      </div>
    </div>
  )
}
