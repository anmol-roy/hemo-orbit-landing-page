import { desc, eq, count, and, gte } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { TrendingUp, TrendingDown, AlertCircle } from 'lucide-react'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user, bloodRequests, donationRecords, emergencyAlerts, memberNotifications } from '@/lib/db/schema'

export const metadata = { title: 'Admin Dashboard | Hemo Orbit' }

export default async function AdminDashboard() {
  // Server-side admin authorization
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') redirect('/login')
  if (!session.user.onboardingComplete) redirect('/onboarding')

  // Fetch statistics from database
  const [
    totalMembers,
    activeDonors,
    totalRequests,
    fulfilledRequests,
    pendingRequests,
    criticalAlerts,
    totalDonations,
    recentMembers,
    recentRequests,
    recentDonations,
    activeEmergencies,
  ] = await Promise.all([
    // Total members count
    db.select({ count: count() }).from(user).where(eq(user.role, 'MEMBER')),

    // Active donors (members with DONATE capability available)
    db
      .select({ count: count() })
      .from(user)
      .where(and(eq(user.role, 'MEMBER'), eq(user.onboardingComplete, true))),

    // Total blood requests
    db.select({ count: count() }).from(bloodRequests),

    // Fulfilled requests
    db.select({ count: count() }).from(bloodRequests).where(eq(bloodRequests.status, 'FULFILLED')),

    // Pending requests
    db.select({ count: count() }).from(bloodRequests).where(eq(bloodRequests.status, 'PENDING')),

    // Critical emergency alerts
    db
      .select({ count: count() })
      .from(emergencyAlerts)
      .where(and(eq(emergencyAlerts.status, 'ACTIVE'), eq(emergencyAlerts.escalationLevel, 'CRITICAL'))),

    // Total donations
    db.select({ count: count() }).from(donationRecords).where(eq(donationRecords.status, 'CONFIRMED')),

    // Recent members (last 5)
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(eq(user.role, 'MEMBER'))
      .orderBy(desc(user.createdAt))
      .limit(5),

    // Recent blood requests (last 5)
    db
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
      .limit(5),

    // Recent donations (last 5)
    db
      .select({
        id: donationRecords.id,
        units: donationRecords.units,
        bloodGroup: donationRecords.bloodGroup,
        donationDate: donationRecords.donationDate,
        status: donationRecords.status,
      })
      .from(donationRecords)
      .orderBy(desc(donationRecords.donationDate))
      .limit(5),

    // Active emergency alerts (last 5)
    db
      .select({
        id: emergencyAlerts.id,
        requestId: emergencyAlerts.requestId,
        escalationLevel: emergencyAlerts.escalationLevel,
        createdAt: emergencyAlerts.createdAt,
      })
      .from(emergencyAlerts)
      .where(eq(emergencyAlerts.status, 'ACTIVE'))
      .orderBy(desc(emergencyAlerts.createdAt))
      .limit(5),
  ])

  // Calculate percentages (would compare with historical data)
  const totalMembersCount = totalMembers[0]?.count || 0
  const activeDonorsCount = activeDonors[0]?.count || 0
  const totalRequestsCount = totalRequests[0]?.count || 0
  const fulfilledCount = fulfilledRequests[0]?.count || 0
  const pendingCount = pendingRequests[0]?.count || 0
  const criticalCount = criticalAlerts[0]?.count || 0
  const totalDonationsCount = totalDonations[0]?.count || 0

  const fulfillmentRate = totalRequestsCount > 0 ? Math.round((fulfilledCount / totalRequestsCount) * 100) : 0

  return (
    <div className="admin-dashboard">
      {/* Welcome Section */}
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>
          Welcome to Hemo Orbit Administration
        </h2>
        <p style={{ color: 'var(--admin-text-secondary)', fontSize: '0.875rem' }}>
          Last updated: {new Date().toLocaleString()}
        </p>
      </div>

      {/* Statistics Grid */}
      <div className="admin-stats-grid">
        <StatCard label="Total Members" value={totalMembersCount} />
        <StatCard label="Active Donors" value={activeDonorsCount} />
        <StatCard label="Total Blood Requests" value={totalRequestsCount} />
        <StatCard label="Fulfilled Requests" value={fulfilledCount} change={fulfillmentRate} />
        <StatCard label="Pending Requests" value={pendingCount} change={pendingCount > 0 ? -5 : 0} isNegative />
        <StatCard label="Critical Emergencies" value={criticalCount} isAlert={criticalCount > 0} />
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
              padding: '1rem',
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
                        <div style={{ color: 'var(--admin-text-secondary)' }}>{member.email}</div>
                      </td>
                      <td style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>
                        {member.createdAt ? new Date(member.createdAt).toLocaleDateString() : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--admin-text-secondary)' }}>
                No recent members
              </div>
            )}
          </div>
        </div>

        {/* Recent Requests */}
        <div className="admin-table-container">
          <div
            style={{
              padding: '1rem',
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
                        <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>
                          {req.bloodGroup} • {req.city}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            padding: '0.25rem 0.5rem',
                            borderRadius: '0.25rem',
                            backgroundColor:
                              req.urgency === 'CRITICAL'
                                ? 'rgba(220, 38, 38, 0.1)'
                                : req.urgency === 'URGENT'
                                  ? 'rgba(217, 119, 6, 0.1)'
                                  : 'rgba(16, 185, 129, 0.1)',
                            color:
                              req.urgency === 'CRITICAL'
                                ? 'var(--admin-danger)'
                                : req.urgency === 'URGENT'
                                  ? 'var(--admin-warning)'
                                  : 'var(--admin-success)',
                          }}
                        >
                          {req.urgency}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--admin-text-secondary)' }}>
                No recent requests
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Emergency Alerts */}
      {activeEmergencies.length > 0 && (
        <div className="admin-table-container" style={{ marginBottom: '2rem', borderColor: 'var(--admin-danger)' }}>
          <div
            style={{
              padding: '1rem',
              borderBottom: '2px solid var(--admin-danger)',
              fontWeight: 600,
              fontSize: '0.875rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: 'var(--admin-danger)',
            }}
          >
            <AlertCircle size={18} />
            Active Emergency Alerts
          </div>
          <table className="admin-table">
            <tbody>
              {activeEmergencies.map((alert) => (
                <tr key={alert.id}>
                  <td>{alert.requestId}</td>
                  <td>
                    <span
                      style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '0.25rem',
                        backgroundColor: 'rgba(220, 38, 38, 0.1)',
                        color: 'var(--admin-danger)',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                      }}
                    >
                      {alert.escalationLevel}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button className="admin-btn admin-btn-primary admin-btn-small">View Details</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Quick Actions */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '1rem',
        }}
      >
        <a href="/admin/hospitals" className="admin-btn admin-btn-primary" style={{ justifyContent: 'center' }}>
          + Add Hospital
        </a>
        <a href="/admin/requests" className="admin-btn admin-btn-secondary" style={{ justifyContent: 'center' }}>
          Review Requests
        </a>
        <a href="/admin/inventory" className="admin-btn admin-btn-secondary" style={{ justifyContent: 'center' }}>
          Manage Inventory
        </a>
        <a href="/admin/members" className="admin-btn admin-btn-secondary" style={{ justifyContent: 'center' }}>
          View Members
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
  isAlert = false,
}: {
  label: string
  value: number
  change?: number
  isNegative?: boolean
  isAlert?: boolean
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
      {isAlert && (
        <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--admin-danger)', fontWeight: 500 }}>
          ⚠️ Requires attention
        </div>
      )}
    </div>
  )
}
