'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user, donationRecords, bloodRequests, hospitalRecords } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

export default async function ReportsPage() {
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
  const hospitals = await db.select().from(hospitalRecords)

  const reportTypes = [
    {
      name: 'Member Report',
      description: 'Complete member database with participation types',
      count: allUsers.length,
      type: 'member',
    },
    {
      name: 'Donation Report',
      description: 'All donation records with donor and blood group info',
      count: donations.length,
      type: 'donation',
    },
    {
      name: 'Blood Request Report',
      description: 'All blood requests with fulfillment status',
      count: requests.length,
      type: 'request',
    },
    {
      name: 'Hospital Report',
      description: 'Partner hospital information and statistics',
      count: hospitals.length,
      type: 'hospital',
    },
    {
      name: 'Blood Group Report',
      description: 'Supply and demand analysis by blood group',
      count: 8,
      type: 'bloodgroup',
    },
    {
      name: 'Fulfillment Report',
      description: 'Request fulfillment rates and timelines',
      count: requests.length,
      type: 'fulfillment',
    },
  ]

  const bloodGroupStats = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => {
    const donated = donations.filter(d => d.bloodGroup === bg).length
    const requested = requests.filter(r => r.bloodGroup === bg).length
    const fulfilled = requests
      .filter(r => r.bloodGroup === bg && r.status === 'FULFILLED')
      .length

    return {
      bloodGroup: bg,
      donated,
      requested,
      fulfilled,
      fulfillmentRate: requested > 0 ? Math.round((fulfilled / requested) * 100) : 0,
    }
  })

  const fulfillmentStats = {
    pending: requests.filter(r => r.status === 'PENDING').length,
    active: requests.filter(r => r.status === 'ACTIVE').length,
    fulfilled: requests.filter(r => r.status === 'FULFILLED').length,
    cancelled: requests.filter(r => r.status === 'CANCELLED').length,
  }

  return (
    <div className="admin-reports-page">
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Reports & Export</h1>
          <p>Generate and download reports</p>
        </div>
        <div className="admin-page-actions">
          <button className="admin-btn admin-btn-secondary">View All Reports</button>
          <button className="admin-btn admin-btn-secondary">Schedule Report</button>
        </div>
      </div>

      {/* Report Templates */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Available Reports</h2>
        </div>
        <div className="admin-reports-grid">
          {reportTypes.map(report => (
            <div key={report.type} className="admin-report-card">
              <div className="admin-report-title">{report.name}</div>
              <div className="admin-report-description">{report.description}</div>
              <div className="admin-report-count">{report.count} records</div>
              <div className="admin-report-actions">
                <button className="admin-btn admin-btn-small admin-btn-secondary">View</button>
                <button className="admin-btn admin-btn-small admin-btn-secondary">Export CSV</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Fulfillment Summary</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Status</th>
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
                    backgroundColor: '#f9731620',
                    color: '#f97316',
                  }}
                >
                  Pending
                </span>
              </td>
              <td className="admin-table-cell font-semibold">{fulfillmentStats.pending}</td>
              <td className="admin-table-cell">
                {requests.length > 0
                  ? Math.round((fulfillmentStats.pending / requests.length) * 100)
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
                  Active
                </span>
              </td>
              <td className="admin-table-cell font-semibold">{fulfillmentStats.active}</td>
              <td className="admin-table-cell">
                {requests.length > 0
                  ? Math.round((fulfillmentStats.active / requests.length) * 100)
                  : 0}
                %
              </td>
            </tr>
            <tr className="admin-table-row">
              <td className="admin-table-cell">
                <span
                  className="admin-badge"
                  style={{
                    backgroundColor: '#4ade8020',
                    color: '#4ade80',
                  }}
                >
                  Fulfilled
                </span>
              </td>
              <td className="admin-table-cell font-semibold">{fulfillmentStats.fulfilled}</td>
              <td className="admin-table-cell">
                {requests.length > 0
                  ? Math.round((fulfillmentStats.fulfilled / requests.length) * 100)
                  : 0}
                %
              </td>
            </tr>
            <tr className="admin-table-row">
              <td className="admin-table-cell">
                <span
                  className="admin-badge"
                  style={{
                    backgroundColor: '#94a3b820',
                    color: '#64748b',
                  }}
                >
                  Cancelled
                </span>
              </td>
              <td className="admin-table-cell font-semibold">{fulfillmentStats.cancelled}</td>
              <td className="admin-table-cell">
                {requests.length > 0
                  ? Math.round((fulfillmentStats.cancelled / requests.length) * 100)
                  : 0}
                %
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Blood Group Report */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Blood Group Fulfillment Report</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Blood Group</th>
              <th>Donated</th>
              <th>Requested</th>
              <th>Fulfilled</th>
              <th>Fulfillment Rate</th>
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
                <td className="admin-table-cell">
                  <span className="admin-badge-success">{stat.donated}</span>
                </td>
                <td className="admin-table-cell">
                  <span className="admin-badge-warning">{stat.requested}</span>
                </td>
                <td className="admin-table-cell">
                  <span className="admin-badge-info">{stat.fulfilled}</span>
                </td>
                <td className="admin-table-cell">
                  <span
                    className="admin-badge"
                    style={{
                      backgroundColor:
                        stat.fulfillmentRate > 70
                          ? '#4ade8020'
                          : stat.fulfillmentRate > 50
                            ? '#f9731620'
                            : '#ef444420',
                      color:
                        stat.fulfillmentRate > 70
                          ? '#4ade80'
                          : stat.fulfillmentRate > 50
                            ? '#f97316'
                            : '#ef4444',
                    }}
                  >
                    {stat.fulfillmentRate}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Export Options */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Export Options</h2>
        </div>
        <div className="admin-export-grid">
          <div className="admin-export-card">
            <div className="admin-export-title">CSV Export</div>
            <div className="admin-export-description">Export reports as comma-separated values</div>
            <button className="admin-btn admin-btn-secondary" style={{ width: '100%' }}>
              Export CSV
            </button>
          </div>
          <div className="admin-export-card">
            <div className="admin-export-title">Excel Export</div>
            <div className="admin-export-description">Export reports as Excel spreadsheets</div>
            <button className="admin-btn admin-btn-secondary" style={{ width: '100%' }}>
              Export Excel
            </button>
          </div>
          <div className="admin-export-card">
            <div className="admin-export-title">PDF Report</div>
            <div className="admin-export-description">Generate formatted PDF reports</div>
            <button className="admin-btn admin-btn-secondary" style={{ width: '100%' }}>
              Generate PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
