import { desc, eq, and, ilike } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AlertTriangle, ChevronRight, Search } from 'lucide-react'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { bloodRequests, donorResponses } from '@/lib/db/schema'

export const metadata = { title: 'Emergency Monitoring | Admin Dashboard | Hemo Orbit' }

export default async function EmergencyPage({
  searchParams,
}: {
  searchParams: Promise<{ 
    urgency?: string
    bloodGroup?: string
    city?: string
    status?: string
    search?: string
  }>
}) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') redirect('/login')

  const params = await searchParams
  const urgencyFilter = params.urgency || 'all'
  const bloodGroupFilter = params.bloodGroup || 'all'
  const cityFilter = params.city || 'all'
  const statusFilter = params.status || 'PENDING'
  const searchTerm = params.search || ''

  try {
    // Build where conditions
    const conditions: any[] = []
    
    if (statusFilter !== 'all') {
      conditions.push(eq(bloodRequests.status, statusFilter))
    } else {
      // Default to pending emergencies
      conditions.push(eq(bloodRequests.status, 'PENDING'))
    }

    if (searchTerm) {
      conditions.push(ilike(bloodRequests.hospitalName, `%${searchTerm}%`))
    }

    let requests = await db
      .select({
        id: bloodRequests.id,
        bloodGroup: bloodRequests.bloodGroup,
        units: bloodRequests.units,
        urgency: bloodRequests.urgency,
        hospital: bloodRequests.hospitalName,
        city: bloodRequests.city,
        status: bloodRequests.status,
        createdAt: bloodRequests.createdAt,
        patientName: bloodRequests.patientName,
      })
      .from(bloodRequests)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(bloodRequests.createdAt))
      .limit(200)

    // Client-side filtering for additional criteria
    if (urgencyFilter !== 'all') {
      requests = requests.filter(r => r.urgency === urgencyFilter)
    }
    if (bloodGroupFilter !== 'all') {
      requests = requests.filter(r => r.bloodGroup === bloodGroupFilter)
    }
    if (cityFilter !== 'all') {
      requests = requests.filter(r => r.city === cityFilter)
    }

    // Fetch donor responses for all requests
    const responseData = await db.select().from(donorResponses)

    const stats = {
      total: requests.filter(r => r.urgency === 'CRITICAL' || r.urgency === 'URGENT').length,
      critical: requests.filter(r => r.urgency === 'CRITICAL').length,
      pending: requests.filter(r => r.status === 'PENDING').length,
      resolved: requests.filter(r => r.status === 'FULFILLED').length,
      notified: requests.length, // Approximate
      responses: responseData.filter(r => r.status === 'ACCEPTED').length,
    }

    // Get unique values for filters
    const allRequests = await db.select().from(bloodRequests).limit(500)
    const uniqueCities = [...new Set(allRequests.map(r => r.city))].sort()
    const uniqueBloodGroups = [...new Set(allRequests.map(r => r.bloodGroup))].sort()
    const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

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

    return (
      <div className="admin-page">
        <div className="admin-page-header">
          <h1>Emergency Monitoring</h1>
          <p>Monitor critical blood requests and coordinate urgent donor responses</p>
        </div>

        {/* Summary Cards */}
        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="stat-label">Emergency Requests</div>
            <div className="stat-value" style={{ color: '#dc2626' }}>{stats.total}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Critical</div>
            <div className="stat-value" style={{ color: '#dc2626' }}>{stats.critical}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Pending</div>
            <div className="stat-value" style={{ color: '#f59e0b' }}>{stats.pending}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Resolved</div>
            <div className="stat-value" style={{ color: '#10b981' }}>{stats.resolved}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Donors Notified</div>
            <div className="stat-value">{stats.notified}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Responses Received</div>
            <div className="stat-value" style={{ color: '#3b82f6' }}>{stats.responses}</div>
          </div>
        </div>

        {/* Advanced Filters */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem',
          padding: '1.5rem',
          backgroundColor: 'var(--admin-surface)',
          borderRadius: '0.5rem',
          border: '1px solid var(--admin-border)',
        }}>
          {/* Search */}
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search hospital..."
              defaultValue={searchTerm}
              style={{
                width: '100%',
                padding: '0.5rem 1rem 0.5rem 2.5rem',
                border: '1px solid var(--admin-border)',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                backgroundColor: 'var(--admin-background)',
              }}
            />
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
          </div>

          {/* Urgency Filter */}
          <select
            defaultValue={urgencyFilter}
            style={{
              padding: '0.5rem 1rem',
              border: '1px solid var(--admin-border)',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              cursor: 'pointer',
              backgroundColor: 'var(--admin-background)',
            }}
          >
            <option value="all">All Urgency</option>
            <option value="CRITICAL">Critical</option>
            <option value="URGENT">Urgent</option>
            <option value="NORMAL">Normal</option>
          </select>

          {/* Blood Group Filter */}
          <select
            defaultValue={bloodGroupFilter}
            style={{
              padding: '0.5rem 1rem',
              border: '1px solid var(--admin-border)',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              cursor: 'pointer',
              backgroundColor: 'var(--admin-background)',
            }}
          >
            <option value="all">All Blood Groups</option>
            {bloodGroups.map(bg => <option key={bg} value={bg}>{bg}</option>)}
          </select>

          {/* City Filter */}
          <select
            defaultValue={cityFilter}
            style={{
              padding: '0.5rem 1rem',
              border: '1px solid var(--admin-border)',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              cursor: 'pointer',
              backgroundColor: 'var(--admin-background)',
            }}
          >
            <option value="all">All Cities</option>
            {uniqueCities.map(city => <option key={city} value={city}>{city}</option>)}
          </select>

          {/* Status Filter */}
          <select
            defaultValue={statusFilter}
            style={{
              padding: '0.5rem 1rem',
              border: '1px solid var(--admin-border)',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              cursor: 'pointer',
              backgroundColor: 'var(--admin-background)',
            }}
          >
            <option value="PENDING">Pending</option>
            <option value="FULFILLED">Fulfilled</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="all">All Status</option>
          </select>
        </div>

        {/* Emergency Request Table */}
        <div className="admin-table-container">
          {requests.length > 0 ? (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Patient/Hospital</th>
                  <th>Blood Group</th>
                  <th>Units</th>
                  <th>City</th>
                  <th>Urgency</th>
                  <th>Status</th>
                  <th>Responses</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => {
                  const requestResponses = responseData.filter(r => r.requestId === request.id)
                  return (
                    <tr key={request.id}>
                      <td style={{ fontWeight: 500, fontFamily: 'monospace', fontSize: '0.875rem' }}>{request.id.substring(0, 8)}</td>
                      <td style={{ fontSize: '0.875rem' }}>
                        <div style={{ fontWeight: 500 }}>{request.hospital}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>{request.patientName}</div>
                      </td>
                      <td style={{ fontWeight: 600, color: '#dc2626' }}>{request.bloodGroup}</td>
                      <td style={{ textAlign: 'center' }}>{request.units}</td>
                      <td style={{ fontSize: '0.875rem' }}>{request.city}</td>
                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.25rem 0.5rem',
                            backgroundColor: 
                              request.urgency === 'CRITICAL' ? 'rgba(220, 38, 38, 0.1)' :
                              request.urgency === 'URGENT' ? 'rgba(245, 158, 11, 0.1)' :
                              'rgba(16, 185, 129, 0.1)',
                            color: getUrgencyColor(request.urgency),
                            borderRadius: '0.25rem',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                          }}
                        >
                          {request.urgency}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.25rem 0.5rem',
                            backgroundColor: request.status === 'PENDING' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                            color: request.status === 'PENDING' ? '#1e40af' : '#065f46',
                            borderRadius: '0.25rem',
                            fontSize: '0.75rem',
                            fontWeight: 500,
                          }}
                        >
                          {request.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 600, color: '#3b82f6' }}>{requestResponses.length}</td>
                      <td style={{ fontSize: '0.875rem' }}>{new Date(request.createdAt).toLocaleDateString()}</td>
                      <td>
                        <a
                          href={`/admin/emergency/${request.id}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            color: '#3b82f6',
                            fontSize: '0.875rem',
                            textDecoration: 'none',
                          }}
                        >
                          Review <ChevronRight size={14} />
                        </a>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-secondary)' }}>
              <AlertTriangle size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
              <p>No emergency requests found</p>
            </div>
          )}
        </div>
      </div>
    )
  } catch (error) {
    console.error('Emergency page error:', error)
    return (
      <div className="admin-page">
        <div className="admin-page-header">
          <h1>Emergency Monitoring</h1>
          <p>Monitor critical blood requests and coordinate urgent donor responses</p>
        </div>
        <div style={{ padding: '2rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderRadius: '0.5rem', color: '#7f1d1d' }}>
          <p>Unable to load emergency data. Some database tables may not be initialized yet.</p>
        </div>
      </div>
    )
  }
}
