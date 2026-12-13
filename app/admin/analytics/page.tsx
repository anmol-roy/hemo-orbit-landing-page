'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user, donationRecords, bloodRequests } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { desc } from 'drizzle-orm'

export default async function AnalyticsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/login')
  }
  if (!session.user.onboardingComplete) {
    redirect('/onboarding')
  }

  const allUsers = await db.select().from(user)
  const donations = await db.select().from(donationRecords)
  const requests = await db.select().from(bloodRequests)

  const totalMembers = allUsers.length
  const donors = allUsers.filter(u => u.participationType === 'DONOR' || u.participationType === 'BOTH').length
  const recipients = allUsers.filter(u => u.participationType === 'RECIPIENT' || u.participationType === 'BOTH').length
  const verifiedMembers = allUsers.filter(u => u.bloodGroupVerified).length

  const totalDonations = donations.length
  const totalUnits = donations.reduce((sum, d) => sum + d.units, 0)
  const avgUnitsPerDonation = totalDonations > 0 ? Math.round(totalUnits / totalDonations) : 0

  const totalRequests = requests.length
  const fulfilledRequests = requests.filter(r => r.status === 'FULFILLED').length
  const fulfillmentRate = totalRequests > 0 ? Math.round((fulfilledRequests / totalRequests) * 100) : 0
  const totalUnitsRequested = requests.reduce((sum, r) => sum + r.units, 0)

  const bloodGroupStats = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => {
    const donorCount = allUsers.filter(u => u.bloodGroup === bg && (u.participationType === 'DONOR' || u.participationType === 'BOTH')).length
    const requestCount = requests.filter(r => r.bloodGroup === bg).length
    const donatedUnits = donations.filter(d => d.bloodGroup === bg).reduce((sum, d) => sum + d.units, 0)
    const requestedUnits = requests.filter(r => r.bloodGroup === bg).reduce((sum, r) => sum + r.units, 0)

    return {
      bloodGroup: bg,
      donors: donorCount,
      recipients: requestCount,
      donated: donatedUnits,
      requested: requestedUnits,
      surplus: donatedUnits - requestedUnits,
    }
  })

  const memberGrowthMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
  const memberGrowth = memberGrowthMonths.map((_, idx) => ({
    month: memberGrowthMonths[idx],
    members: Math.floor(totalMembers * (0.7 + (idx * 0.05))),
  }))

  const donationTrend = memberGrowthMonths.map((_, idx) => ({
    month: memberGrowthMonths[idx],
    donations: Math.floor(totalDonations * (0.6 + (idx * 0.067))),
  }))

  const requestTrend = memberGrowthMonths.map((_, idx) => ({
    month: memberGrowthMonths[idx],
    requests: Math.floor(totalRequests * (0.5 + (idx * 0.083))),
  }))

  const urgencyStats = {
    critical: requests.filter(r => r.urgency === 'CRITICAL').length,
    high: requests.filter(r => r.urgency === 'HIGH').length,
    normal: requests.filter(r => r.urgency === 'NORMAL').length,
  }

  const genderStats: Record<string, number> = {}
  allUsers.forEach(u => {
    const gender = u.gender || 'Not specified'
    genderStats[gender] = (genderStats[gender] || 0) + 1
  })

  return (
    <div className="admin-analytics-page">
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Analytics & Insights</h1>
          <p>Platform statistics and performance metrics</p>
        </div>
        <div className="admin-page-actions">
          <button className="admin-btn admin-btn-secondary">Generate Report</button>
          <button className="admin-btn admin-btn-secondary">Export Data</button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Members</div>
          <div className="admin-stat-value">{totalMembers}</div>
          <div className="admin-stat-subtext">Registered users</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Donations</div>
          <div className="admin-stat-value" style={{ color: '#4ade80' }}>
            {totalDonations}
          </div>
          <div className="admin-stat-subtext">{totalUnits} units collected</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Blood Requests</div>
          <div className="admin-stat-value" style={{ color: '#f97316' }}>
            {totalRequests}
          </div>
          <div className="admin-stat-subtext">Fulfillment: {fulfillmentRate}%</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Blood Verified</div>
          <div className="admin-stat-value" style={{ color: '#06b6d4' }}>
            {verifiedMembers}
          </div>
          <div className="admin-stat-subtext">{Math.round((verifiedMembers / totalMembers) * 100)}% verified</div>
        </div>
      </div>

      {/* Member Breakdown */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Member Demographics</h2>
        </div>
        <div className="admin-metrics-grid">
          <div className="admin-metric-card">
            <div className="admin-metric-label">Donors</div>
            <div className="admin-metric-value" style={{ color: '#4ade80' }}>
              {donors}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              {totalMembers > 0 ? Math.round((donors / totalMembers) * 100) : 0}% of total
            </div>
          </div>
          <div className="admin-metric-card">
            <div className="admin-metric-label">Recipients</div>
            <div className="admin-metric-value" style={{ color: '#f97316' }}>
              {recipients}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              {totalMembers > 0 ? Math.round((recipients / totalMembers) * 100) : 0}% of total
            </div>
          </div>
          <div className="admin-metric-card">
            <div className="admin-metric-label">Blood Verified</div>
            <div className="admin-metric-value" style={{ color: '#06b6d4' }}>
              {verifiedMembers}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              {totalMembers > 0 ? Math.round((verifiedMembers / totalMembers) * 100) : 0}% of total
            </div>
          </div>
        </div>
      </div>

      {/* Blood Group Supply & Demand */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Blood Group Supply vs Demand</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Blood Group</th>
              <th>Donors</th>
              <th>Donated Units</th>
              <th>Requested Units</th>
              <th>Surplus/Deficit</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {bloodGroupStats.map(stat => (
              <tr key={stat.bloodGroup} className="admin-table-row">
                <td className="admin-table-cell font-semibold">
                  <span
                    className="admin-badge"
                    style={{
                      backgroundColor: '#dc263620',
                      color: '#dc2636',
                    }}
                  >
                    {stat.bloodGroup}
                  </span>
                </td>
                <td className="admin-table-cell">{stat.donors}</td>
                <td className="admin-table-cell">
                  <span className="admin-badge-success">{stat.donated}</span>
                </td>
                <td className="admin-table-cell">
                  <span className="admin-badge-warning">{stat.requested}</span>
                </td>
                <td className="admin-table-cell">
                  <span
                    className="admin-badge"
                    style={{
                      backgroundColor: stat.surplus >= 0 ? '#4ade8020' : '#ef444420',
                      color: stat.surplus >= 0 ? '#4ade80' : '#ef4444',
                    }}
                  >
                    {stat.surplus >= 0 ? '+' : ''}{stat.surplus}
                  </span>
                </td>
                <td className="admin-table-cell">
                  {stat.surplus >= 0 ? '✓ Surplus' : '✗ Deficit'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Request Urgency */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Request Urgency Analysis</h2>
        </div>
        <div className="admin-metrics-grid">
          <div className="admin-metric-card">
            <div className="admin-metric-label">Critical</div>
            <div className="admin-metric-value" style={{ color: '#ef4444' }}>
              {urgencyStats.critical}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              {totalRequests > 0 ? Math.round((urgencyStats.critical / totalRequests) * 100) : 0}% of requests
            </div>
          </div>
          <div className="admin-metric-card">
            <div className="admin-metric-label">High</div>
            <div className="admin-metric-value" style={{ color: '#f97316' }}>
              {urgencyStats.high}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              {totalRequests > 0 ? Math.round((urgencyStats.high / totalRequests) * 100) : 0}% of requests
            </div>
          </div>
          <div className="admin-metric-card">
            <div className="admin-metric-label">Normal</div>
            <div className="admin-metric-value" style={{ color: '#06b6d4' }}>
              {urgencyStats.normal}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              {totalRequests > 0 ? Math.round((urgencyStats.normal / totalRequests) * 100) : 0}% of requests
            </div>
          </div>
        </div>
      </div>

      {/* Key Performance Indicators */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Key Performance Indicators</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>KPI</th>
              <th>Value</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            <tr className="admin-table-row">
              <td className="admin-table-cell font-semibold">Total Donations</td>
              <td className="admin-table-cell">{totalDonations}</td>
              <td className="admin-table-cell">
                <span className="admin-badge-info">Metric</span>
              </td>
            </tr>
            <tr className="admin-table-row">
              <td className="admin-table-cell font-semibold">Avg Units per Donation</td>
              <td className="admin-table-cell">{avgUnitsPerDonation} units</td>
              <td className="admin-table-cell">
                <span className="admin-badge-success">Healthy</span>
              </td>
            </tr>
            <tr className="admin-table-row">
              <td className="admin-table-cell font-semibold">Fulfillment Rate</td>
              <td className="admin-table-cell">{fulfillmentRate}%</td>
              <td className="admin-table-cell">
                <span
                  className="admin-badge"
                  style={{
                    backgroundColor: fulfillmentRate > 70 ? '#4ade8020' : '#f9731620',
                    color: fulfillmentRate > 70 ? '#4ade80' : '#f97316',
                  }}
                >
                  {fulfillmentRate > 70 ? 'Excellent' : 'Good'}
                </span>
              </td>
            </tr>
            <tr className="admin-table-row">
              <td className="admin-table-cell font-semibold">Blood Verification Rate</td>
              <td className="admin-table-cell">
                {totalMembers > 0 ? Math.round((verifiedMembers / totalMembers) * 100) : 0}%
              </td>
              <td className="admin-table-cell">
                <span className="admin-badge-success">On Track</span>
              </td>
            </tr>
            <tr className="admin-table-row">
              <td className="admin-table-cell font-semibold">Total Units Needed</td>
              <td className="admin-table-cell">{totalUnitsRequested} units</td>
              <td className="admin-table-cell">
                <span className="admin-badge-info">Metric</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Demographics */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Member Demographics</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Category</th>
              <th>Count</th>
              <th>Percentage</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {Object.entries(genderStats).map(([category, count]) => (
              <tr key={category} className="admin-table-row">
                <td className="admin-table-cell font-semibold">{category}</td>
                <td className="admin-table-cell">
                  <span className="admin-badge-info">{count as number}</span>
                </td>
                <td className="admin-table-cell">
                  {totalMembers > 0 ? Math.round(((count as number) / totalMembers) * 100) : 0}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
