import { desc, eq, ilike, and } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Search, ChevronRight, Users } from 'lucide-react'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user, bloodRequests } from '@/lib/db/schema'

export const metadata = { title: 'Recipients | Admin Dashboard | Hemo Orbit' }

export default async function RecipientsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; bloodGroup?: string }>
}) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') redirect('/login')

  const params = await searchParams
  const search = params.search || ''
  const bloodGroupFilter = params.bloodGroup || 'all'

  const conditions: any[] = [eq(user.role, 'MEMBER')]
  if (search) conditions.push(ilike(user.name, `%${search}%`))
  if (bloodGroupFilter !== 'all') conditions.push(eq(user.bloodGroup, bloodGroupFilter))

  const members = await db
    .select()
    .from(user)
    .where(and(...conditions))
    .orderBy(desc(user.createdAt))
    .limit(100)

  const allRequests = await db.select().from(bloodRequests)

  const stats = {
    total: members.length,
    active: members.filter(m => m.onboardingComplete).length,
    totalRequests: allRequests.length,
    pendingRequests: allRequests.filter(r => r.status === 'PENDING').length,
    fulfilledRequests: allRequests.filter(r => r.status === 'FULFILLED').length,
  }

  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>Recipient Management</h1>
        <p>Manage members requesting blood and monitor their request activity</p>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="stat-label">Total Recipients</div>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">Active Recipients</div>
          <div className="stat-value" style={{ color: '#10b981' }}>{stats.active}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">Total Requests</div>
          <div className="stat-value">{stats.totalRequests}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">Pending Requests</div>
          <div className="stat-value" style={{ color: '#f59e0b' }}>{stats.pendingRequests}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">Fulfilled Requests</div>
          <div className="stat-value" style={{ color: '#10b981' }}>{stats.fulfilledRequests}</div>
        </div>
      </div>

      <div className="admin-filters">
        <div style={{ position: 'relative', flex: 1, minWidth: '250px' }}>
          <input
            type="text"
            placeholder="Search by name..."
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
        <select
          defaultValue={bloodGroupFilter}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid var(--admin-border)',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            cursor: 'pointer',
            backgroundColor: 'var(--admin-surface)',
          }}
        >
          <option value="all">All Blood Groups</option>
          {bloodGroups.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>

      <div className="admin-table-container">
        {members.length > 0 ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Blood Group</th>
                <th>City</th>
                <th>Total Requests</th>
                <th>Active Requests</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => {
                const memberRequests = allRequests.filter(r => r.userId === member.id)
                const activeRequests = memberRequests.filter(r => r.status === 'PENDING')
                return (
                  <tr key={member.id}>
                    <td style={{ fontWeight: 500 }}>{member.name}</td>
                    <td style={{ fontSize: '0.875rem' }}>{member.email}</td>
                    <td style={{ fontWeight: 600, color: '#dc2626' }}>{member.bloodGroup || '-'}</td>
                    <td>{member.city || '-'}</td>
                    <td style={{ textAlign: 'center' }}>{memberRequests.length}</td>
                    <td style={{ textAlign: 'center', color: '#f59e0b', fontWeight: 600 }}>{activeRequests.length}</td>
                    <td>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '0.25rem 0.5rem',
                          backgroundColor: member.onboardingComplete ? 'rgba(16, 185, 129, 0.1)' : 'rgba(107, 114, 128, 0.1)',
                          color: member.onboardingComplete ? '#065f46' : '#374151',
                          borderRadius: '0.25rem',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                        }}
                      >
                        {member.onboardingComplete ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <a
                        href={`/admin/recipients/${member.id}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.5rem',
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
            <Users size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
            <p>No recipients found</p>
          </div>
        )}
      </div>
    </div>
  )
}
