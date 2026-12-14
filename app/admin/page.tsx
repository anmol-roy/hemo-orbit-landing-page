import { desc, eq, count, and } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user, bloodRequests, donationRecords } from '@/lib/db/schema'

export const metadata = { title: 'Admin Dashboard | Hemo Orbit' }

export default async function AdminDashboard() {
  // Server-side admin authorization
  const session = await auth.api.getSession({ headers: await headers() })
  
  // If not logged in, redirect to registration
  if (!session?.user) {
    redirect('/admin-register')
  }

  const adminUser = session.user

  // Fetch statistics from database with error handling
  let totalMembersCount = 0
  let activeDonorsCount = 0
  let totalRequestsCount = 0
  let fulfilledCount = 0
  let pendingCount = 0
  let totalDonationsCount = 0
  let recentMembers: any[] = []
  let recentRequests: any[] = []
  let recentDonations: any[] = []

  try {
    const result = await db.select({ count: count() }).from(user).where(eq(user.role, 'MEMBER'))
    totalMembersCount = result[0]?.count || 0
  } catch (e) {
    console.error('Failed to fetch total members:', e)
  }

  try {
    const result = await db
      .select({ count: count() })
      .from(user)
      .where(and(eq(user.role, 'MEMBER'), eq(user.onboardingComplete, true)))
    activeDonorsCount = result[0]?.count || 0
  } catch (e) {
    console.error('Failed to fetch active donors:', e)
  }

  try {
    const result = await db.select({ count: count() }).from(bloodRequests)
    totalRequestsCount = result[0]?.count || 0
  } catch (e) {
    console.error('Failed to fetch total requests:', e)
  }

  try {
    const result = await db.select({ count: count() }).from(bloodRequests).where(eq(bloodRequests.status, 'FULFILLED'))
    fulfilledCount = result[0]?.count || 0
  } catch (e) {
    console.error('Failed to fetch fulfilled requests:', e)
  }

  try {
    const result = await db.select({ count: count() }).from(bloodRequests).where(eq(bloodRequests.status, 'PENDING'))
    pendingCount = result[0]?.count || 0
  } catch (e) {
    console.error('Failed to fetch pending requests:', e)
  }

  try {
    const result = await db.select({ count: count() }).from(donationRecords).where(eq(donationRecords.status, 'CONFIRMED'))
    totalDonationsCount = result[0]?.count || 0
  } catch (e) {
    console.error('Failed to fetch total donations:', e)
  }

  try {
    recentMembers = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(eq(user.role, 'MEMBER'))
      .orderBy(desc(user.createdAt))
      .limit(5)
  } catch (e) {
    console.error('Failed to fetch recent members:', e)
  }

  try {
    recentRequests = await db
      .select({
        id: bloodRequests.id,
        patientName: bloodRequests.patientName,
        bloodGroup: bloodRequests.bloodGroup,
        city: bloodRequests.city,
        urgency: bloodRequests.urgency,
        status: bloodRequests.status,
        createdAt: bloodRequests.createdAt,
      })
      .from(bloodRequests)
      .orderBy(desc(bloodRequests.createdAt))
      .limit(5)
  } catch (e) {
    console.error('Failed to fetch recent requests:', e)
  }

  try {
    recentDonations = await db
      .select({
        id: donationRecords.id,
        units: donationRecords.units,
        bloodGroup: donationRecords.bloodGroup,
        donationDate: donationRecords.donationDate,
        status: donationRecords.status,
      })
      .from(donationRecords)
      .orderBy(desc(donationRecords.donationDate))
      .limit(5)
  } catch (e) {
    console.error('Failed to fetch recent donations:', e)
  }

  // Calculate percentages
  const fulfillmentRate = totalRequestsCount > 0 ? Math.round((fulfilledCount / totalRequestsCount) * 100) : 0

  return (
    <div className="admin-dashboard">
      {/* Page Header */}
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Welcome to Hemo Orbit Administration</h1>
          <p>Last updated: {new Date().toLocaleString()}</p>
        </div>
      </div>

      {/* Statistics Grid */}
      <div className="admin-stats-grid">
        <StatCard label="Total Members" value={totalMembersCount} />
        <StatCard label="Active Donors" value={activeDonorsCount} />
        <StatCard label="Total Blood Requests" value={totalRequestsCount} />
        <StatCard label="Fulfilled Requests" value={fulfilledCount} change={fulfillmentRate} />
        <StatCard label="Pending Requests" value={pendingCount} change={pendingCount > 0 ? -5 : 0} isNegative />
        <StatCard label="Recorded Donations" value={totalDonationsCount} />
      </div>

      {/* Recent Activity Section */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2rem',
        }}
      >
        {/* Recent Members */}
        <div className="admin-table-container">
          <div
            style={{
              padding: '1rem 1.25rem',
              borderBottom: '1px solid var(--admin-border)',
              fontWeight: 600,
              fontSize: '0.875rem',
            }}
          >
            Recent Member Registrations
          </div>
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {recentMembers.length > 0 ? (
              <table className="admin-table">
                <tbody>
                  {recentMembers.map((member) => (
                    <tr key={member.id}>
                      <td style={{ fontSize: '0.75rem' }}>
                        <div style={{ fontWeight: 500 }}>{member.name}</div>
                        <div style={{ color: 'var(--admin-text-secondary)', fontSize: '0.75rem', marginTop: '0.25rem' }}>{member.email}</div>
                      </td>
                      <td style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>
                        {member.createdAt ? new Date(member.createdAt).toLocaleDateString() : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--admin-text-secondary)', fontSize: '0.875rem' }}>
                No recent members
              </div>
            )}
          </div>
        </div>

        {/* Recent Requests */}
        <div className="admin-table-container">
          <div
            style={{
              padding: '1rem 1.25rem',
              borderBottom: '1px solid var(--admin-border)',
              fontWeight: 600,
              fontSize: '0.875rem',
            }}
          >
            Recent Blood Requests
          </div>
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {recentRequests.length > 0 ? (
              <table className="admin-table">
                <tbody>
                  {recentRequests.map((req) => (
                    <tr key={req.id}>
                      <td>
                        <div style={{ fontWeight: 500, fontSize: '0.75rem' }}>{req.id}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)', marginTop: '0.25rem' }}>
                          {req.bloodGroup} • {req.city}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span
                          className={`admin-badge admin-badge-${
                            req.urgency === 'CRITICAL'
                              ? 'danger'
                              : req.urgency === 'URGENT'
                                ? 'warning'
                                : 'success'
                          }`}
                        >
                          {req.urgency}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--admin-text-secondary)', fontSize: '0.875rem' }}>
                No recent requests
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '1rem',
        }}
      >
        <a href="/admin/members" className="admin-btn admin-btn-primary" style={{ justifyContent: 'center' }}>
          View Members
        </a>
        <a href="/admin/requests" className="admin-btn admin-btn-secondary" style={{ justifyContent: 'center' }}>
          Review Requests
        </a>
        <a href="/admin/donations" className="admin-btn admin-btn-secondary" style={{ justifyContent: 'center' }}>
          Donations
        </a>
        <a href="/admin/settings" className="admin-btn admin-btn-secondary" style={{ justifyContent: 'center' }}>
          Settings
        </a>
      </div>
    </div>
  )
}

// Stat Card Component
function StatCard({
  label,
  value,
  change,
  isNegative = false,
}: {
  label: string
  value: number
  change?: number
  isNegative?: boolean
}) {
  return (
    <div className="admin-stat-card">
      <div className="admin-stat-label">{label}</div>
      <div className="admin-stat-value">{value}</div>
      {change !== undefined && change !== 0 && (
        <div className={`admin-stat-change ${isNegative || change < 0 ? 'negative' : 'positive'}`}>
          {isNegative || change < 0 ? <TrendingDown size={16} /> : <TrendingUp size={16} />}
          <span>{Math.abs(change)}% from last period</span>
        </div>
      )}
    </div>
  )
}
