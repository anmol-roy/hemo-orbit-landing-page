'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { emergencyAlerts, bloodRequests, user } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { desc } from 'drizzle-orm'

export default async function EmergencyPage() {
  // Server-side auth check
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/login')
  }
  if (!session.user.onboardingComplete) {
    redirect('/onboarding')
  }

  // Fetch all emergency alerts and related data
  const alerts = await db
    .select()
    .from(emergencyAlerts)
    .orderBy(desc(emergencyAlerts.createdAt))

  const allRequests = await db
    .select()
    .from(bloodRequests)

  const allUsers = await db
    .select()
    .from(user)

  // Build user map for quick lookup
  const userMap = new Map(allUsers.map(u => [u.id, u]))

  // Build alert list with related request info
  const alertsWithDetails = alerts.map(alert => {
    const request = allRequests.find(r => r.id === alert.requestId)
    const requester = request ? userMap.get(request.userId) : null

    return {
      ...alert,
      request,
      requester,
      responseRate: alert.notifiedDonors > 0 ? Math.round((alert.respondedDonors / alert.notifiedDonors) * 100) : 0,
      timeActive: alert.resolvedAt
        ? Math.round(
            (new Date(alert.resolvedAt).getTime() - new Date(alert.createdAt).getTime()) / (1000 * 60)
          )
        : Math.round(
            (new Date().getTime() - new Date(alert.createdAt).getTime()) / (1000 * 60)
          ),
    }
  })

  // Statistics
  const activeAlerts = alertsWithDetails.filter(a => a.status === 'ACTIVE').length
  const resolvedAlerts = alertsWithDetails.filter(a => a.status === 'RESOLVED').length
  const criticalAlerts = alertsWithDetails.filter(a => a.escalationLevel === 'CRITICAL').length
  const totalNotified = alertsWithDetails.reduce((sum, a) => sum + a.notifiedDonors, 0)
  const totalResponded = alertsWithDetails.reduce((sum, a) => sum + a.respondedDonors, 0)
  const averageResponseRate =
    totalNotified > 0 ? Math.round((totalResponded / totalNotified) * 100) : 0

  // Escalation level breakdown
  const escalationStats = {
    normal: alertsWithDetails.filter(a => a.escalationLevel === 'NORMAL').length,
    high: alertsWithDetails.filter(a => a.escalationLevel === 'HIGH').length,
    critical: criticalAlerts,
  }

  // Blood group demand in alerts
  const demandByBloodGroup = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => ({
    bloodGroup: bg,
    count: alertsWithDetails.filter(a => a.request?.bloodGroup === bg).length,
    totalUnits: alertsWithDetails
      .filter(a => a.request?.bloodGroup === bg)
      .reduce((sum, a) => sum + (a.request?.units || 0), 0),
  }))

  return (
    <div className="admin-emergency-page">
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Emergency Management</h1>
          <p>Monitor critical blood requests and emergency alerts</p>
        </div>
        <div className="admin-page-actions">
          <button className="admin-btn admin-btn-secondary">Create Emergency Alert</button>
          <button className="admin-btn admin-btn-secondary">View Analytics</button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Active Emergencies</div>
          <div className="admin-stat-value" style={{ color: '#ef4444' }}>
            {activeAlerts}
          </div>
          <div className="admin-stat-subtext">Currently ongoing</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Critical Alerts</div>
          <div className="admin-stat-value" style={{ color: '#dc2636' }}>
            {criticalAlerts}
          </div>
          <div className="admin-stat-subtext">Top priority</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Avg Response Rate</div>
          <div className="admin-stat-value" style={{ color: '#06b6d4' }}>
            {averageResponseRate}%
          </div>
          <div className="admin-stat-subtext">Donor engagement</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Resolved</div>
          <div className="admin-stat-value" style={{ color: '#4ade80' }}>
            {resolvedAlerts}
          </div>
          <div className="admin-stat-subtext">Completed alerts</div>
        </div>
      </div>

      {/* Escalation Level Distribution */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Escalation Level Breakdown</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Escalation Level</th>
              <th>Count</th>
              <th>Percentage</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            <tr className="admin-table-row">
              <td className="admin-table-cell">
                <span
                  className="admin-badge"
                  style={{
                    backgroundColor: '#06b6d420',
                    color: '#06b6d4',
                  }}
                >
                  NORMAL
                </span>
              </td>
              <td className="admin-table-cell font-semibold">{escalationStats.normal}</td>
              <td className="admin-table-cell">
                {alerts.length > 0
                  ? Math.round((escalationStats.normal / alerts.length) * 100)
                  : 0}
                %
              </td>
            </tr>
            <tr className="admin-table-row">
              <td className="admin-table-cell">
                <span
                  className="admin-badge"
                  style={{
                    backgroundColor: '#f9731620',
                    color: '#f97316',
                  }}
                >
                  HIGH
                </span>
              </td>
              <td className="admin-table-cell font-semibold">{escalationStats.high}</td>
              <td className="admin-table-cell">
                {alerts.length > 0
                  ? Math.round((escalationStats.high / alerts.length) * 100)
                  : 0}
                %
              </td>
            </tr>
            <tr className="admin-table-row">
              <td className="admin-table-cell">
                <span
                  className="admin-badge"
                  style={{
                    backgroundColor: '#ef444420',
                    color: '#ef4444',
                  }}
                >
                  CRITICAL
                </span>
              </td>
              <td className="admin-table-cell font-semibold">{escalationStats.critical}</td>
              <td className="admin-table-cell">
                {alerts.length > 0
                  ? Math.round((escalationStats.critical / alerts.length) * 100)
                  : 0}
                %
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Blood Group Demand in Emergencies */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Critical Blood Group Demand</h2>
        </div>
        <div className="admin-blood-group-grid">
          {demandByBloodGroup.map(stat => (
            <div key={stat.bloodGroup} className="admin-bg-emergency-card">
              <div className="admin-bg-title">{stat.bloodGroup}</div>
              <div className="admin-bg-emergency-alerts">{stat.count} alerts</div>
              <div className="admin-bg-emergency-units">{stat.totalUnits} units needed</div>
            </div>
          ))}
        </div>
      </div>

      {/* Active Emergencies */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Active Emergency Alerts</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Alert ID</th>
              <th>Patient</th>
              <th>Blood Group</th>
              <th>Units Needed</th>
              <th>Escalation</th>
              <th>Notified</th>
              <th>Responded</th>
              <th>Time Active</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {alertsWithDetails
              .filter(a => a.status === 'ACTIVE')
              .slice(0, 25)
              .map(alert => {
                const escalationColor =
                  alert.escalationLevel === 'CRITICAL'
                    ? '#ef4444'
                    : alert.escalationLevel === 'HIGH'
                      ? '#f97316'
                      : '#06b6d4'

                return (
                  <tr key={alert.id} className="admin-table-row">
                    <td className="admin-table-cell font-mono text-sm">{alert.id.slice(0, 8)}</td>
                    <td className="admin-table-cell font-semibold">
                      {alert.request?.patientName || '—'}
                    </td>
                    <td className="admin-table-cell">
                      <span
                        className="admin-badge"
                        style={{
                          backgroundColor: '#dc263620',
                          color: '#dc2636',
                        }}
                      >
                        {alert.request?.bloodGroup || '—'}
                      </span>
                    </td>
                    <td className="admin-table-cell">{alert.request?.units || 0}</td>
                    <td className="admin-table-cell">
                      <span
                        className="admin-badge"
                        style={{
                          backgroundColor: `${escalationColor}20`,
                          color: escalationColor,
                        }}
                      >
                        {alert.escalationLevel}
                      </span>
                    </td>
                    <td className="admin-table-cell">
                      <span className="admin-badge-info">{alert.notifiedDonors}</span>
                    </td>
                    <td className="admin-table-cell">
                      <span className="admin-badge-success">{alert.respondedDonors}</span>
                    </td>
                    <td className="admin-table-cell">{alert.timeActive} min</td>
                    <td className="admin-table-cell">
                      <span
                        className="admin-badge"
                        style={{
                          backgroundColor: '#ef444420',
                          color: '#ef4444',
                        }}
                      >
                        ACTIVE
                      </span>
                    </td>
                  </tr>
                )
              })}
          </tbody>
        </table>

        {alertsWithDetails.filter(a => a.status === 'ACTIVE').length === 0 && (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
            No active emergency alerts at the moment.
          </div>
        )}
      </div>

      {/* Recent Resolved Emergencies */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Recently Resolved Emergencies</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Patient</th>
              <th>Blood Group</th>
              <th>Units Requested</th>
              <th>Escalation</th>
              <th>Donor Response Rate</th>
              <th>Resolution Time</th>
              <th>Resolved</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {alertsWithDetails
              .filter(a => a.status === 'RESOLVED')
              .slice(0, 20)
              .map(alert => {
                const escalationColor =
                  alert.escalationLevel === 'CRITICAL'
                    ? '#ef4444'
                    : alert.escalationLevel === 'HIGH'
                      ? '#f97316'
                      : '#06b6d4'

                return (
                  <tr key={alert.id} className="admin-table-row">
                    <td className="admin-table-cell font-semibold">
                      {alert.request?.patientName || '—'}
                    </td>
                    <td className="admin-table-cell">
                      <span
                        className="admin-badge"
                        style={{
                          backgroundColor: '#dc263620',
                          color: '#dc2636',
                        }}
                      >
                        {alert.request?.bloodGroup || '—'}
                      </span>
                    </td>
                    <td className="admin-table-cell">{alert.request?.units || 0}</td>
                    <td className="admin-table-cell">
                      <span
                        className="admin-badge"
                        style={{
                          backgroundColor: `${escalationColor}20`,
                          color: escalationColor,
                        }}
                      >
                        {alert.escalationLevel}
                      </span>
                    </td>
                    <td className="admin-table-cell">
                      <span
                        className="admin-badge"
                        style={{
                          backgroundColor: alert.responseRate > 50 ? '#4ade8020' : '#f1f5f920',
                          color: alert.responseRate > 50 ? '#4ade80' : '#64748b',
                        }}
                      >
                        {alert.responseRate}%
                      </span>
                    </td>
                    <td className="admin-table-cell">{alert.timeActive} min</td>
                    <td className="admin-table-cell text-sm">{alert.resolvedAt?.toString().split('T')[0]}</td>
                  </tr>
                )
              })}
          </tbody>
        </table>

        {alertsWithDetails.filter(a => a.status === 'RESOLVED').length === 0 && (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
            No resolved emergency alerts yet.
          </div>
        )}
      </div>

      {/* Quick Stats */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Engagement Metrics</h2>
        </div>
        <div className="admin-metrics-grid">
          <div className="admin-metric-card">
            <div className="admin-metric-label">Total Donors Notified</div>
            <div className="admin-metric-value">{totalNotified}</div>
          </div>
          <div className="admin-metric-card">
            <div className="admin-metric-label">Total Responded</div>
            <div className="admin-metric-value" style={{ color: '#4ade80' }}>
              {totalResponded}
            </div>
          </div>
          <div className="admin-metric-card">
            <div className="admin-metric-label">Average Response Rate</div>
            <div className="admin-metric-value" style={{ color: '#06b6d4' }}>
              {averageResponseRate}%
            </div>
          </div>
          <div className="admin-metric-card">
            <div className="admin-metric-label">Total Alerts</div>
            <div className="admin-metric-value">{alerts.length}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
