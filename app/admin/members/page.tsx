import { desc, eq, ilike, and } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Search, ChevronDown } from 'lucide-react'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'

export const metadata = { title: 'Members | Admin Dashboard | Hemo Orbit' }

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; sort?: string }>
}) {
  // Server-side admin authorization
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') redirect('/login')

  const params = await searchParams
  const search = params.search || ''
  const statusFilter = params.status || 'all'
  const sort = params.sort || 'latest'

  // Build where conditions
  const conditions = [eq(user.role, 'MEMBER')]

  if (search) {
    conditions.push(
      ilike(user.name, `%${search}%`)
    )
  }

  if (statusFilter === 'verified') {
    conditions.push(eq(user.emailVerified, true))
  } else if (statusFilter === 'unverified') {
    conditions.push(eq(user.emailVerified, false))
  }

  // Fetch members with sorting
  const orderByField = sort === 'oldest' ? user.createdAt : desc(user.createdAt)
  const members = await db.select().from(user).where(and(...conditions)).orderBy(orderByField).limit(100)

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
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Members</h2>
        <a href="#" className="admin-btn admin-btn-primary">
          + Add Member
        </a>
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
            placeholder="Search by name or email..."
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
          <option value="verified">Verified</option>
          <option value="unverified">Unverified</option>
        </select>

        {/* Sort */}
        <select
          defaultValue={sort}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid var(--admin-border)',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            cursor: 'pointer',
            backgroundColor: 'var(--admin-surface)',
          }}
        >
          <option value="latest">Latest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      {/* Table */}
      <div className="admin-table-container">
        {members.length > 0 ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Blood Group</th>
                <th>Participation</th>
                <th>Registered</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id}>
                  <td style={{ fontWeight: 500 }}>{member.name}</td>
                  <td style={{ fontSize: '0.875rem', color: 'var(--admin-text-secondary)' }}>{member.email}</td>
                  <td style={{ fontSize: '0.875rem' }}>{member.phoneNumber}</td>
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
                      {member.bloodGroup || '—'}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.875rem' }}>{member.participationType || 'Not set'}</span>
                  </td>
                  <td style={{ fontSize: '0.875rem', color: 'var(--admin-text-secondary)' }}>
                    {member.createdAt ? new Date(member.createdAt).toLocaleDateString() : '—'}
                  </td>
                  <td>
                    <span
                      style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '0.25rem',
                        backgroundColor: member.emailVerified ? 'rgba(22, 163, 74, 0.1)' : 'rgba(217, 119, 6, 0.1)',
                        color: member.emailVerified ? 'var(--admin-success)' : 'var(--admin-warning)',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                      }}
                    >
                      {member.emailVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="admin-btn admin-btn-secondary admin-btn-small">View</button>
                      <button className="admin-btn admin-btn-secondary admin-btn-small">Edit</button>
                    </div>
                  </td>
                </tr>
              ))}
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
            No members found
          </div>
        )}
      </div>

      {/* Pagination placeholder */}
      <div style={{ marginTop: '1.5rem', textAlign: 'center', color: 'var(--admin-text-secondary)', fontSize: '0.875rem' }}>
        Showing {members.length} members
      </div>
    </div>
  )
}
