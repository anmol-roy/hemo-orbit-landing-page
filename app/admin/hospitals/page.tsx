'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { hospitalRecords, inventoryUnits, bloodRequests } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { desc, eq } from 'drizzle-orm'

export default async function HospitalsPage() {
  // Server-side auth check
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/login')
  }
  if (!session.user.onboardingComplete) {
    redirect('/onboarding')
  }

  // Fetch all hospitals
  const hospitals = await db
    .select()
    .from(hospitalRecords)
    .orderBy(desc(hospitalRecords.createdAt))

  // Fetch inventory and requests for stats
  const allInventory = await db
    .select()
    .from(inventoryUnits)

  const allRequests = await db
    .select()
    .from(bloodRequests)

  // Build hospital list with stats
  const hospitalStats = hospitals.map(hospital => {
    const inventory = allInventory.filter(i => i.hospitalId === hospital.id)
    const requests = allRequests.filter(r => r.hospitalName === hospital.name)

    const availableStock = inventory.filter(i => i.status === 'AVAILABLE').length
    const reservedStock = inventory.filter(i => i.status === 'RESERVED').length
    const pendingRequests = requests.filter(r => r.status === 'PENDING').length
    const fulfilledRequests = requests.filter(r => r.status === 'FULFILLED').length

    return {
      ...hospital,
      availableStock,
      reservedStock,
      totalStock: inventory.length,
      pendingRequests,
      fulfilledRequests,
      totalRequests: requests.length,
      bloodServices: hospital.bloodServices ? JSON.parse(hospital.bloodServices) : [],
    }
  })

  // Statistics
  const totalHospitals = hospitals.length
  const activeHospitals = hospitalStats.filter(h => h.status === 'ACTIVE').length
  const totalInventory = allInventory.length
  const totalRequests = allRequests.length

  // Count by state
  const hospitalsByState: Record<string, number> = {}
  hospitals.forEach(h => {
    hospitalsByState[h.state] = (hospitalsByState[h.state] || 0) + 1
  })

  const stateStats = Object.entries(hospitalsByState)
    .map(([state, count]) => ({ state, count: count as number }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  return (
    <div className="admin-hospitals-page">
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Hospital Management</h1>
          <p>Manage partner hospitals and their blood inventory</p>
        </div>
        <div className="admin-page-actions">
          <button className="admin-btn admin-btn-secondary">Add Hospital</button>
          <button className="admin-btn admin-btn-secondary">Export List</button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Hospitals</div>
          <div className="admin-stat-value">{totalHospitals}</div>
          <div className="admin-stat-subtext">Partner hospitals</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Active Hospitals</div>
          <div className="admin-stat-value" style={{ color: '#4ade80' }}>
            {activeHospitals}
          </div>
          <div className="admin-stat-subtext">Currently operational</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Inventory</div>
          <div className="admin-stat-value" style={{ color: '#06b6d4' }}>
            {totalInventory}
          </div>
          <div className="admin-stat-subtext">Blood units stored</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Blood Requests</div>
          <div className="admin-stat-value" style={{ color: '#a855f7' }}>
            {totalRequests}
          </div>
          <div className="admin-stat-subtext">Total requests</div>
        </div>
      </div>

      {/* Hospitals by State */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Hospitals by State (Top 10)</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>State</th>
              <th>Number of Hospitals</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {stateStats.map((stat, idx) => (
              <tr key={stat.state} className="admin-table-row">
                <td className="admin-table-cell font-semibold">{stat.state}</td>
                <td className="admin-table-cell">
                  <span className="admin-badge-info">{stat.count}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Hospital Directory */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Hospital Directory</h2>
          <input
            type="text"
            placeholder="Search hospitals..."
            className="admin-search-input"
          />
        </div>

        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Hospital Name</th>
              <th>Location</th>
              <th>Contact</th>
              <th>Inventory</th>
              <th>Requests</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {hospitalStats.slice(0, 50).map(hospital => (
              <tr key={hospital.id} className="admin-table-row">
                <td className="admin-table-cell font-semibold">{hospital.name}</td>
                <td className="admin-table-cell text-sm">
                  {hospital.city}, {hospital.state} {hospital.pincode}
                </td>
                <td className="admin-table-cell text-sm">
                  <div>{hospital.contactNumber}</div>
                  <div style={{ color: '#64748b', fontSize: '0.875rem' }}>{hospital.email}</div>
                </td>
                <td className="admin-table-cell">
                  <span className="admin-badge-info">{hospital.totalStock}</span>
                  <span className="admin-badge-success">{hospital.availableStock} avail</span>
                </td>
                <td className="admin-table-cell">
                  <span className="admin-badge-warning">{hospital.pendingRequests} pending</span>
                  <span className="admin-badge-success">{hospital.fulfilledRequests} done</span>
                </td>
                <td className="admin-table-cell">
                  <span
                    className="admin-badge"
                    style={{
                      backgroundColor: hospital.status === 'ACTIVE' ? '#4ade8020' : '#f1f5f920',
                      color: hospital.status === 'ACTIVE' ? '#4ade80' : '#64748b',
                    }}
                  >
                    {hospital.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {hospitalStats.length > 50 && (
          <div className="admin-pagination">
            <p>Showing 50 of {hospitalStats.length} hospitals</p>
          </div>
        )}
      </div>

      {/* Top Hospitals by Activity */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Top Hospitals by Activity</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Rank</th>
              <th>Hospital</th>
              <th>Inventory Units</th>
              <th>Pending Requests</th>
              <th>Fulfilled Requests</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {hospitalStats
              .sort((a, b) => b.totalRequests - a.totalRequests || b.totalStock - a.totalStock)
              .slice(0, 15)
              .map((hospital, idx) => (
                <tr key={hospital.id} className="admin-table-row">
                  <td className="admin-table-cell font-bold" style={{ color: '#a855f7' }}>
                    #{idx + 1}
                  </td>
                  <td className="admin-table-cell font-semibold">{hospital.name}</td>
                  <td className="admin-table-cell">
                    <span className="admin-badge-info">{hospital.totalStock}</span>
                  </td>
                  <td className="admin-table-cell">
                    <span className="admin-badge-warning">{hospital.pendingRequests}</span>
                  </td>
                  <td className="admin-table-cell">
                    <span className="admin-badge-success">{hospital.fulfilledRequests}</span>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* Hospital Details */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Detailed Hospital Information</h2>
        </div>
        <div className="admin-hospital-details-grid">
          {hospitalStats.slice(0, 6).map(hospital => (
            <div key={hospital.id} className="admin-hospital-card">
              <div className="admin-hospital-name">{hospital.name}</div>
              <div className="admin-hospital-info">
                <div className="admin-hospital-row">
                  <span className="admin-hospital-label">Address:</span>
                  <span className="admin-hospital-value">
                    {hospital.address}, {hospital.city}, {hospital.state}
                  </span>
                </div>
                <div className="admin-hospital-row">
                  <span className="admin-hospital-label">Contact:</span>
                  <span className="admin-hospital-value">{hospital.contactNumber}</span>
                </div>
                <div className="admin-hospital-row">
                  <span className="admin-hospital-label">Email:</span>
                  <span className="admin-hospital-value">{hospital.email}</span>
                </div>
                <div className="admin-hospital-row">
                  <span className="admin-hospital-label">Status:</span>
                  <span
                    className="admin-badge"
                    style={{
                      backgroundColor: hospital.status === 'ACTIVE' ? '#4ade8020' : '#f1f5f920',
                      color: hospital.status === 'ACTIVE' ? '#4ade80' : '#64748b',
                    }}
                  >
                    {hospital.status}
                  </span>
                </div>
              </div>
              <div className="admin-hospital-stats">
                <div className="admin-hospital-stat">
                  <div className="admin-hospital-stat-label">Inventory</div>
                  <div className="admin-hospital-stat-value">{hospital.totalStock}</div>
                </div>
                <div className="admin-hospital-stat">
                  <div className="admin-hospital-stat-label">Requests</div>
                  <div className="admin-hospital-stat-value">{hospital.totalRequests}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
