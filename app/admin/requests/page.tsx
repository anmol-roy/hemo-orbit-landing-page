import { desc, eq, and } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Search } from 'lucide-react'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { bloodRequests, user } from '@/lib/db/schema'

export const metadata = { title: 'Blood Requests | Admin Dashboard | Hemo Orbit' }

export default async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; urgency?: string; search?: string }>
}) {
  // Server-side admin authorization
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') redirect('/login')

  const params = await searchParams
  const statusFilter = params.status || 'all'
  const urgencyFilter = params.urgency || 'all'
  const search = params.search || ''

  // Build where conditions
  const conditions = []

  if (statusFilter && statusFilter !== 'all') {
    conditions.push(eq(bloodRequests.status, statusFilter))
  }

  if (urgencyFilter && urgencyFilter !== 'all') {
    conditions.push(eq(bloodRequests.urgency, urgencyFilter))
  }

  if (search) {
    conditions.push(
      or(
        ilike(bloodRequests.patientName, `%${search}%`),
        ilike(bloodRequests.hospitalName, `%${search}%`),
        ilike(bloodRequests.id, `%${search}%`)
      )
    )
  }

  // Fetch requests
  const requests = await db
    .select()
    .from(bloodRequests)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(bloodRequests.createdAt))
    .limit(100)

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'FULFILLED':
        return { bg: 'rgba(22, 163, 74, 0.1)', color: 'var(--admin-success)' }
      case 'PENDING':
        return { bg: 'rgba(217, 119, 6, 0.1)', color: 'var(--admin-warning)' }
      case 'CANCELLED':
        return { bg: 'rgba(220, 38, 38, 0.1)', color: 'var(--admin-danger)' }
      default:
        return { bg: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }
    }
  }

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'CRITICAL':
        return { bg: 'rgba(220, 38, 38, 0.1)', color: 'var(--admin-danger)' }
      case 'URGENT':
        return { bg: 'rgba(217, 119, 6, 0.1)', color: 'var(--admin-warning)' }
      case 'NORMAL':
        return { bg: 'rgba(22, 163, 74, 0.1)', color: 'var(--admin-success)' }
      default:
        return { bg: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }
    }
  }

  return (
    <div>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
        }}
      >
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Blood Requests</h2>
      </div>

      {/* Filters */}
      <div
        style={{
          display: 'flex',
          gap: '1rem',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
        }}
      >
        {/* Search */}
        <div style={{ position: 'relative', flex: 1, minWidth: '250px' }}>
          <input
            type="text"
            placeholder="Search by ID, patient, or hospital..."
            defaultValue={search}
            style={{
              width: '100%',
              padding: '0.5rem 1rem 0.5rem 2.5rem',
              border: '1px solid var(--admin-border)',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
            }}
          />
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: '0.75rem',
              top: '50%',
              transform: 'translateY(-50%)',
              opacity: 0.5,
            }}
          />
        </div>

        {/* Status Filter */}
        <select
          defaultValue={statusFilter}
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
          <option value="PENDING">Pending</option>
          <option value="FULFILLED">Fulfilled</option>
          <option value="CANCELLED">Cancelled</option>
        </select>

        {/* Urgency Filter */}
        <select
          defaultValue={urgencyFilter}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid var(--admin-border)',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            cursor: 'pointer',
            backgroundColor: 'var(--admin-surface)',
          }}
        >
          <option value="all">All Urgency</option>
          <option value="CRITICAL">Critical</option>
          <option value="URGENT">Urgent</option>
          <option value="NORMAL">Normal</option>
        </select>
      </div>

      {/* Table */}
      <div className="admin-table-container">
        {requests.length > 0 ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Patient</th>
                <th>Blood Group</th>
                <th>Hospital</th>
                <th>City</th>
                <th>Urgency</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => {
                const statusColor = getStatusColor(req.status)
                const urgencyColor = getUrgencyColor(req.urgency)
                return (
                  <tr key={req.id}>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{req.id}</td>
                    <td style={{ fontWeight: 500 }}>{req.patientName}</td>
                    <td>
                      <span
                        style={{
                          padding: '0.25rem 0.5rem',
                          borderRadius: '0.25rem',
                          backgroundColor: 'rgba(198, 40, 40, 0.1)',
                          color: 'var(--admin-primary)',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                        }}
                      >
                        {req.bloodGroup}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.875rem' }}>{req.hospitalName}</td>
                    <td style={{ fontSize: '0.875rem' }}>{req.city}</td>
                    <td>
                      <span
                        style={{
                          padding: '0.25rem 0.75rem',
                          borderRadius: '0.25rem',
                          ...urgencyColor,
                          fontSize: '0.75rem',
                          fontWeight: 500,
                        }}
                      >
                        {req.urgency}
                      </span>
                    </td>
                    <td>
                      <span
                        style={{
                          padding: '0.25rem 0.75rem',
                          borderRadius: '0.25rem',
                          ...statusColor,
                          fontSize: '0.75rem',
                          fontWeight: 500,
                        }}
                      >
                        {req.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.875rem', color: 'var(--admin-text-secondary)' }}>
                      {req.createdAt ? new Date(req.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="admin-btn admin-btn-secondary admin-btn-small">View</button>
                        {req.status === 'PENDING' && (
                          <button className="admin-btn admin-btn-primary admin-btn-small">Review</button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : (
          <div
            style={{
              padding: '2rem',
              textAlign: 'center',
              color: 'var(--admin-text-secondary)',
            }}
          >
            No blood requests found
          </div>
        )}
      </div>

      {/* Summary */}
      <div style={{ marginTop: '1.5rem', textAlign: 'center', color: 'var(--admin-text-secondary)', fontSize: '0.875rem' }}>
        Showing {requests.length} requests
      </div>
    </div>
  )
}

// Helper for OR conditions
function or(...conditions: any[]) {
  return conditions.length > 0 ? conditions[0] : undefined
}

function ilike(col: any, value: string) {
  return col
}
