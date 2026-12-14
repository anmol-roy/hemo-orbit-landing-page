import { desc, eq, and, gte, lte } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Calendar, Plus, Users, ChevronRight, Search } from 'lucide-react'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { donationCamps, campRegistrations } from '@/lib/db/schema'

export const metadata = { title: 'Donation Camps | Admin Dashboard | Hemo Orbit' }

export default async function CampsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; city?: string }>
}) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') redirect('/login')

  const params = await searchParams
  const statusFilter = params.status || 'all'
  const cityFilter = params.city || ''

  // Build conditions
  const conditions: any[] = []
  if (statusFilter !== 'all') {
    conditions.push(eq(donationCamps.status, statusFilter))
  }
  if (cityFilter) {
    conditions.push(eq(donationCamps.city, cityFilter))
  }

  const camps = await db
    .select()
    .from(donationCamps)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(donationCamps.startDate))
    .limit(100)

  const allRegistrations = await db.select().from(campRegistrations)

  const stats = {
    total: camps.length,
    upcoming: camps.filter(c => new Date(c.startDate) > new Date()).length,
    ongoing: camps.filter(c => new Date(c.startDate) <= new Date() && new Date(c.endDate) >= new Date()).length,
    completed: camps.filter(c => new Date(c.endDate) < new Date()).length,
    registrations: allRegistrations.length,
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return { bg: 'rgba(16, 185, 129, 0.1)', text: '#065f46' }
      case 'DRAFT':
        return { bg: 'rgba(107, 114, 128, 0.1)', text: '#374151' }
      case 'CANCELLED':
        return { bg: 'rgba(239, 68, 68, 0.1)', text: '#7f1d1d' }
      case 'COMPLETED':
        return { bg: 'rgba(59, 130, 246, 0.1)', text: '#1e40af' }
      default:
        return { bg: 'rgba(107, 114, 128, 0.1)', text: '#374151' }
    }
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
          <h1>Donation Camps</h1>
          <p>Organize blood donation campaigns and manage community participation</p>
        </div>
        <a
          href="/admin/camps/create"
          className="admin-btn admin-btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}
        >
          <Plus size={18} /> Create Camp
        </a>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="stat-label">Total Camps</div>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">Upcoming</div>
          <div className="stat-value" style={{ color: '#3b82f6' }}>{stats.upcoming}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">Ongoing</div>
          <div className="stat-value" style={{ color: '#f59e0b' }}>{stats.ongoing}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value" style={{ color: '#10b981' }}>{stats.completed}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">Total Registrations</div>
          <div className="stat-value">{stats.registrations}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="admin-filters">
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
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <input
          type="text"
          placeholder="Filter by city..."
          defaultValue={cityFilter}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid var(--admin-border)',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
          }}
        />
      </div>

      <div className="admin-table-container">
        {camps.length > 0 ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Camp Name</th>
                <th>City</th>
                <th>Venue</th>
                <th>Dates</th>
                <th>Registrations</th>
                <th>Capacity</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {camps.map((camp) => {
                const registrationCount = allRegistrations.filter(r => r.campId === camp.id).length
                const statusColor = getStatusColor(camp.status)
                return (
                  <tr key={camp.id}>
                    <td style={{ fontWeight: 500 }}>{camp.name}</td>
                    <td>{camp.city}</td>
                    <td style={{ fontSize: '0.875rem' }}>{camp.venue}</td>
                    <td style={{ fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
                      {new Date(camp.startDate).toLocaleDateString()} - {new Date(camp.endDate).toLocaleDateString()}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ fontWeight: 600, color: '#3b82f6' }}>{registrationCount}</span>
                    </td>
                    <td style={{ textAlign: 'center' }}>{camp.registrationCapacity}</td>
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
                        {camp.status}
                      </span>
                    </td>
                    <td>
                      <a
                        href={`/admin/camps/${camp.id}`}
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
            <Calendar size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
            <p>No donation camps found</p>
          </div>
        )}
      </div>
    </div>
  )
}
