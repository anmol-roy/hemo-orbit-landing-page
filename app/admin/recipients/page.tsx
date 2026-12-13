'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user, bloodRequests, memberPreferences } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { eq, desc, inArray } from 'drizzle-orm'

export default async function RecipientsPage() {
  // Server-side auth check
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/login')
  }
  if (!session.user.onboardingComplete) {
    redirect('/onboarding')
  }

  // Fetch all users with RECIPIENT participation type
  const allUsers = await db
    .select()
    .from(user)
    .orderBy(desc(user.createdAt))

  // Filter to recipients
  const recipientIds = allUsers
    .filter(u => u.participationType === 'RECIPIENT' || u.participationType === 'BOTH')
    .map(u => u.id)

  // Get recipient preferences
  const recipientPreferences = recipientIds.length > 0
    ? await db
        .select()
        .from(memberPreferences)
        .where(inArray(memberPreferences.userId, recipientIds))
    : []

  // Get all blood requests
  const allRequests = await db
    .select()
    .from(bloodRequests)
    .orderBy(desc(bloodRequests.createdAt))

  // Build recipient list with stats
  const recipients = allUsers
    .filter(u => u.participationType === 'RECIPIENT' || u.participationType === 'BOTH')
    .map(recipient => {
      const prefs = recipientPreferences.find(p => p.userId === recipient.id)
      const requests = allRequests.filter(r => r.userId === recipient.id)
      const activeRequests = requests.filter(r => r.status === 'PENDING' || r.status === 'ACTIVE').length
      const fulfilledRequests = requests.filter(r => r.status === 'FULFILLED').length

      return {
        ...recipient,
        preferences: prefs,
        totalRequests: requests.length,
        activeRequests,
        fulfilledRequests,
        contactMethod: prefs?.recipientPreferredContactMethod || 'Not set',
      }
    })

  // Statistics
  const totalRecipients = recipients.length
  const recipientsWithActiveRequests = recipients.filter(r => r.activeRequests > 0).length
  const totalRequestsCreated = allRequests.length
  const fulfillmentRate =
    totalRequestsCreated > 0
      ? Math.round(
          (allRequests.filter(r => r.status === 'FULFILLED').length / totalRequestsCreated) * 100
        )
      : 0

  // Count by urgency
  const requestsByUrgency = {
    critical: allRequests.filter(r => r.urgency === 'CRITICAL').length,
    high: allRequests.filter(r => r.urgency === 'HIGH').length,
    normal: allRequests.filter(r => r.urgency === 'NORMAL').length,
  }

  // Count by status
  const requestsByStatus = {
    pending: allRequests.filter(r => r.status === 'PENDING').length,
    active: allRequests.filter(r => r.status === 'ACTIVE').length,
    fulfilled: allRequests.filter(r => r.status === 'FULFILLED').length,
    cancelled: allRequests.filter(r => r.status === 'CANCELLED').length,
  }

  // Blood group demand
  const demandByBloodGroup = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => ({
    bloodGroup: bg,
    demand: allRequests.filter(r => r.bloodGroup === bg).length,
    totalUnits: allRequests.filter(r => r.bloodGroup === bg).reduce((sum, r) => sum + r.units, 0),
  }))

  return (
    <div className="admin-recipients-page">
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Recipient Management</h1>
          <p>Track blood requests and recipient demand patterns</p>
        </div>
        <div className="admin-page-actions">
          <button className="admin-btn admin-btn-secondary">View Analytics</button>
          <button className="admin-btn admin-btn-secondary">Export Report</button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Recipients</div>
          <div className="admin-stat-value">{totalRecipients}</div>
          <div className="admin-stat-subtext">Registered recipients</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Active Requests</div>
          <div className="admin-stat-value" style={{ color: '#f97316' }}>
            {requestsByStatus.pending + requestsByStatus.active}
          </div>
          <div className="admin-stat-subtext">Pending or in progress</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Fulfillment Rate</div>
          <div className="admin-stat-value" style={{ color: '#4ade80' }}>
            {fulfillmentRate}%
          </div>
          <div className="admin-stat-subtext">Requests fulfilled</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Units Needed</div>
          <div className="admin-stat-value" style={{ color: '#06b6d4' }}>
            {allRequests.reduce((sum, r) => sum + r.units, 0)}
          </div>
          <div className="admin-stat-subtext">Blood units requested</div>
        </div>
      </div>

      {/* Request Status Overview */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Request Status Distribution</h2>
        </div>
        <div className="admin-status-grid">
          <div className="admin-status-card">
            <div className="admin-status-label">Pending</div>
            <div className="admin-status-value" style={{ color: '#f97316' }}>
              {requestsByStatus.pending}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Active</div>
            <div className="admin-status-value" style={{ color: '#06b6d4' }}>
              {requestsByStatus.active}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Fulfilled</div>
            <div className="admin-status-value" style={{ color: '#4ade80' }}>
              {requestsByStatus.fulfilled}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Cancelled</div>
            <div className="admin-status-value" style={{ color: '#94a3b8' }}>
              {requestsByStatus.cancelled}
            </div>
          </div>
        </div>
      </div>

      {/* Urgency Distribution */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Request Urgency Levels</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Urgency Level</th>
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
                    backgroundColor: '#ef444420',
                    color: '#ef4444',
                  }}
                >
                  CRITICAL
                </span>
              </td>
              <td className="admin-table-cell font-semibold">{requestsByUrgency.critical}</td>
              <td className="admin-table-cell">
                {totalRequestsCreated > 0
                  ? Math.round((requestsByUrgency.critical / totalRequestsCreated) * 100)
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
              <td className="admin-table-cell font-semibold">{requestsByUrgency.high}</td>
              <td className="admin-table-cell">
                {totalRequestsCreated > 0
                  ? Math.round((requestsByUrgency.high / totalRequestsCreated) * 100)
                  : 0}
                %
              </td>
            </tr>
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
              <td className="admin-table-cell font-semibold">{requestsByUrgency.normal}</td>
              <td className="admin-table-cell">
                {totalRequestsCreated > 0
                  ? Math.round((requestsByUrgency.normal / totalRequestsCreated) * 100)
                  : 0}
                %
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Blood Group Demand */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Blood Group Demand</h2>
        </div>
        <div className="admin-blood-group-grid">
          {demandByBloodGroup.map(stat => (
            <div key={stat.bloodGroup} className="admin-bg-demand-card">
              <div className="admin-bg-title">{stat.bloodGroup}</div>
              <div className="admin-bg-demand-requests">{stat.demand} requests</div>
              <div className="admin-bg-demand-units">{stat.totalUnits} units needed</div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Requests */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Recent Blood Requests</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Patient</th>
              <th>Blood Group</th>
              <th>Units</th>
              <th>Urgency</th>
              <th>Hospital</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {allRequests.slice(0, 25).map(request => {
              const urgencyColor =
                request.urgency === 'CRITICAL'
                  ? '#ef4444'
                  : request.urgency === 'HIGH'
                    ? '#f97316'
                    : '#06b6d4'

              const statusColor =
                request.status === 'FULFILLED'
                  ? '#4ade80'
                  : request.status === 'CANCELLED'
                    ? '#94a3b8'
                    : request.status === 'ACTIVE'
                      ? '#06b6d4'
                      : '#f97316'

              return (
                <tr key={request.id} className="admin-table-row">
                  <td className="admin-table-cell font-semibold">{request.patientName}</td>
                  <td className="admin-table-cell">
                    <span
                      className="admin-badge"
                      style={{
                        backgroundColor: '#dc263620',
                        color: '#dc2636',
                      }}
                    >
                      {request.bloodGroup}
                    </span>
                  </td>
                  <td className="admin-table-cell">{request.units}</td>
                  <td className="admin-table-cell">
                    <span
                      className="admin-badge"
                      style={{
                        backgroundColor: `${urgencyColor}20`,
                        color: urgencyColor,
                      }}
                    >
                      {request.urgency}
                    </span>
                  </td>
                  <td className="admin-table-cell text-sm">{request.hospitalName}</td>
                  <td className="admin-table-cell">
                    <span
                      className="admin-badge"
                      style={{
                        backgroundColor: `${statusColor}20`,
                        color: statusColor,
                      }}
                    >
                      {request.status}
                    </span>
                  </td>
                  <td className="admin-table-cell text-sm">{request.createdAt?.toString().split('T')[0]}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Top Recipients */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Top Recipients (Most Requests)</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Name</th>
              <th>Requests Created</th>
              <th>Active Requests</th>
              <th>Fulfilled</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {recipients
              .filter(r => r.totalRequests > 0)
              .sort((a, b) => b.totalRequests - a.totalRequests)
              .slice(0, 10)
              .map(recipient => (
                <tr key={recipient.id} className="admin-table-row">
                  <td className="admin-table-cell font-semibold">{recipient.name}</td>
                  <td className="admin-table-cell">
                    <span className="admin-badge-info">{recipient.totalRequests}</span>
                  </td>
                  <td className="admin-table-cell">
                    <span className="admin-badge-warning">{recipient.activeRequests}</span>
                  </td>
                  <td className="admin-table-cell">
                    <span className="admin-badge-success">{recipient.fulfilledRequests}</span>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
