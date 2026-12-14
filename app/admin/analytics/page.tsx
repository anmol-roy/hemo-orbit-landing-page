import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user, bloodRequests } from '@/lib/db/schema'

export const metadata = { title: 'Analytics | Admin Dashboard | Hemo Orbit' }

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>
}) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') redirect('/login')

  const params = await searchParams
  const period = params.period || '30'

  try {
    // Fetch data
    const allUsers = await db.select().from(user).where(eq(user.role, 'MEMBER'))
    const allRequests = await db.select().from(bloodRequests)

    // Calculate stats
    const stats = {
      totalMembers: allUsers.length,
      totalDonors: allUsers.filter(u => u.onboardingComplete).length,
      totalRequests: allRequests.length,
      fulfilledRequests: allRequests.filter(r => r.status === 'FULFILLED').length,
      completedDonations: 0,
      activeEmergencies: 0,
    }

    // Blood group distribution
    const bloodGroupDist: Record<string, number> = {}
    for (const bg of ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']) {
      bloodGroupDist[bg] = allRequests.filter(r => r.bloodGroup === bg).length
    }

    // Request status distribution
    const statusDist: Record<string, number> = {
      PENDING: allRequests.filter(r => r.status === 'PENDING').length,
      FULFILLED: allRequests.filter(r => r.status === 'FULFILLED').length,
      CANCELLED: allRequests.filter(r => r.status === 'CANCELLED').length,
    }

    // Urgency distribution
    const urgencyDist: Record<string, number> = {
      NORMAL: allRequests.filter(r => r.urgency === 'NORMAL').length,
      URGENT: allRequests.filter(r => r.urgency === 'URGENT').length,
      CRITICAL: allRequests.filter(r => r.urgency === 'CRITICAL').length,
    }

    // City distribution (top 10)
    const cityCount: Record<string, number> = {}
    allRequests.forEach(r => {
      cityCount[r.city] = (cityCount[r.city] || 0) + 1
    })
    const topCities = Object.entries(cityCount)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .slice(0, 10)

    return (
      <div className="admin-page">
        <div className="admin-page-header">
          <h1>Platform Analytics</h1>
          <p>Understand donation activity, requests, donor participation and platform performance</p>
        </div>

        <div style={{ marginBottom: '2rem' }}>
          <label style={{ fontSize: '0.875rem', fontWeight: 600, marginRight: '1rem' }}>
            Period:
          </label>
          <select
            defaultValue={period}
            style={{
              padding: '0.5rem 1rem',
              border: '1px solid var(--admin-border)',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              cursor: 'pointer',
              backgroundColor: 'var(--admin-surface)',
            }}
          >
            <option value="7">Last 7 Days</option>
            <option value="30">Last 30 Days</option>
            <option value="90">Last 90 Days</option>
            <option value="180">Last 6 Months</option>
            <option value="365">This Year</option>
          </select>
        </div>

        {/* Summary Metrics */}
        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="stat-label">Total Members</div>
            <div className="stat-value">{stats.totalMembers}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Active Donors</div>
            <div className="stat-value" style={{ color: '#10b981' }}>{stats.totalDonors}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Total Requests</div>
            <div className="stat-value">{stats.totalRequests}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Fulfilled</div>
            <div className="stat-value" style={{ color: '#3b82f6' }}>{stats.fulfilledRequests}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Completed Donations</div>
            <div className="stat-value" style={{ color: '#dc2626' }}>{stats.completedDonations}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Active Emergencies</div>
            <div className="stat-value" style={{ color: '#f59e0b' }}>{stats.activeEmergencies}</div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
            gap: '2rem',
            marginTop: '2rem',
          }}
        >
          {/* Blood Group Distribution */}
          <div
            style={{
              padding: '1.5rem',
              border: '1px solid var(--admin-border)',
              borderRadius: '0.5rem',
              backgroundColor: 'var(--admin-surface)',
            }}
          >
            <h3 style={{ marginBottom: '1rem', fontWeight: 600 }}>Blood Group Distribution</h3>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              {Object.entries(bloodGroupDist).map(([bg, count]) => (
                <div key={bg} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ minWidth: '50px', fontWeight: 600, color: '#dc2626' }}>{bg}</div>
                  <div
                    style={{
                      flex: 1,
                      height: '8px',
                      backgroundColor: 'var(--admin-border)',
                      borderRadius: '4px',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        backgroundColor: '#dc2626',
                        width: `${Math.min(100, (count / stats.totalRequests) * 100)}%`,
                      }}
                    />
                  </div>
                  <div style={{ minWidth: '40px', textAlign: 'right', fontSize: '0.875rem' }}>{String(count)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Request Status */}
          <div
            style={{
              padding: '1.5rem',
              border: '1px solid var(--admin-border)',
              borderRadius: '0.5rem',
              backgroundColor: 'var(--admin-surface)',
            }}
          >
            <h3 style={{ marginBottom: '1rem', fontWeight: 600 }}>Request Status</h3>
            <div style={{ display: 'grid', gap: '1rem' }}>
              {Object.entries(statusDist).map(([status, count]) => (
                <div key={status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{status}</span>
                  <span style={{ fontWeight: 600, color: status === 'FULFILLED' ? '#10b981' : '#6b7280' }}>{String(count)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Urgency Distribution */}
          <div
            style={{
              padding: '1.5rem',
              border: '1px solid var(--admin-border)',
              borderRadius: '0.5rem',
              backgroundColor: 'var(--admin-surface)',
            }}
          >
            <h3 style={{ marginBottom: '1rem', fontWeight: 600 }}>Request Urgency</h3>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {Object.entries(urgencyDist).map(([urgency, count]) => {
                const color = urgency === 'CRITICAL' ? '#dc2626' : urgency === 'URGENT' ? '#f59e0b' : '#10b981'
                return (
                  <div key={urgency} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div
                      style={{
                        width: '12px',
                        height: '12px',
                        backgroundColor: color,
                        borderRadius: '2px',
                      }}
                    />
                    <span style={{ flex: 1 }}>{urgency}</span>
                    <span style={{ fontWeight: 600 }}>{String(count)}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Top Cities */}
          <div
            style={{
              padding: '1.5rem',
              border: '1px solid var(--admin-border)',
              borderRadius: '0.5rem',
              backgroundColor: 'var(--admin-surface)',
            }}
          >
            <h3 style={{ marginBottom: '1rem', fontWeight: 600 }}>Top Cities by Requests</h3>
            <div style={{ display: 'grid', gap: '0.75rem', fontSize: '0.875rem' }}>
              {topCities.map(([city, count], idx) => (
                <div key={city} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>
                    {idx + 1}. {city}
                  </span>
                  <span style={{ fontWeight: 600 }}>{String(count)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  } catch (error) {
    console.error('Analytics page error:', error)
    return (
      <div className="admin-page">
        <div className="admin-page-header">
          <h1>Platform Analytics</h1>
          <p>Understand donation activity, requests, donor participation and platform performance</p>
        </div>
        <div style={{ padding: '2rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderRadius: '0.5rem', color: '#7f1d1d' }}>
          <p>Unable to load analytics data. Database connection error.</p>
        </div>
      </div>
    )
  }
}
