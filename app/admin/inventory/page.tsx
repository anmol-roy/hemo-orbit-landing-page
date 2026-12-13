'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { inventoryUnits, hospitalRecords } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { desc, eq } from 'drizzle-orm'

const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']
const COMPONENT_TYPES = ['WHOLE_BLOOD', 'PLASMA', 'RBC', 'PLATELETS', 'CRYOPRECIPITATE']

export default async function InventoryPage() {
  // Server-side auth check
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/login')
  }
  if (!session.user.onboardingComplete) {
    redirect('/onboarding')
  }

  // Fetch all inventory units
  const allUnits = await db
    .select()
    .from(inventoryUnits)
    .orderBy(desc(inventoryUnits.createdAt))

  // Fetch hospitals for reference
  const hospitals = await db.select().from(hospitalRecords)

  // Calculate statistics by blood group
  const statsByBloodGroup = BLOOD_GROUPS.map(bg => {
    const bgUnits = allUnits.filter(u => u.bloodGroup === bg)
    return {
      bloodGroup: bg,
      available: bgUnits.filter(u => u.status === 'AVAILABLE').length,
      reserved: bgUnits.filter(u => u.status === 'RESERVED').length,
      used: bgUnits.filter(u => u.status === 'USED').length,
      expired: bgUnits.filter(u => u.status === 'EXPIRED').length,
      total: bgUnits.length,
    }
  })

  // Calculate statistics by component type
  const statsByComponent = COMPONENT_TYPES.map(ct => {
    const ctUnits = allUnits.filter(u => u.componentType === ct)
    return {
      componentType: ct,
      available: ctUnits.filter(u => u.status === 'AVAILABLE').length,
      reserved: ctUnits.filter(u => u.status === 'RESERVED').length,
      used: ctUnits.filter(u => u.status === 'USED').length,
      expired: ctUnits.filter(u => u.status === 'EXPIRED').length,
      total: ctUnits.length,
    }
  })

  // Get recently added units
  const recentUnits = allUnits.slice(0, 20)

  // Calculate total inventory
  const totalAvailable = allUnits.filter(u => u.status === 'AVAILABLE').length
  const totalReserved = allUnits.filter(u => u.status === 'RESERVED').length
  const totalUsed = allUnits.filter(u => u.status === 'USED').length
  const totalExpired = allUnits.filter(u => u.status === 'EXPIRED').length

  // Map hospital IDs to names
  const hospitalMap = new Map(hospitals.map(h => [h.id, h.name]))

  return (
    <div className="admin-inventory-page">
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Blood Inventory</h1>
          <p>Manage blood stock levels and unit tracking</p>
        </div>
        <div className="admin-page-actions">
          <button className="admin-btn admin-btn-secondary">Add Unit</button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Available Units</div>
          <div className="admin-stat-value" style={{ color: '#4ade80' }}>
            {totalAvailable}
          </div>
          <div className="admin-stat-subtext">Ready for use</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Reserved Units</div>
          <div className="admin-stat-value" style={{ color: '#f97316' }}>
            {totalReserved}
          </div>
          <div className="admin-stat-subtext">Allocated</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Used Units</div>
          <div className="admin-stat-value" style={{ color: '#06b6d4' }}>
            {totalUsed}
          </div>
          <div className="admin-stat-subtext">Utilized</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Expired Units</div>
          <div className="admin-stat-value" style={{ color: '#ef4444' }}>
            {totalExpired}
          </div>
          <div className="admin-stat-subtext">Inactive</div>
        </div>
      </div>

      {/* Blood Group Analysis */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Inventory by Blood Group</h2>
        </div>
        <div className="admin-blood-group-grid">
          {statsByBloodGroup.map(stat => (
            <div key={stat.bloodGroup} className="admin-blood-group-card">
              <div className="admin-bg-title">{stat.bloodGroup}</div>
              <div className="admin-bg-stats">
                <div className="admin-bg-stat-row">
                  <span className="admin-bg-label">Available:</span>
                  <span className="admin-bg-value" style={{ color: '#4ade80' }}>
                    {stat.available}
                  </span>
                </div>
                <div className="admin-bg-stat-row">
                  <span className="admin-bg-label">Reserved:</span>
                  <span className="admin-bg-value" style={{ color: '#f97316' }}>
                    {stat.reserved}
                  </span>
                </div>
                <div className="admin-bg-stat-row">
                  <span className="admin-bg-label">Used:</span>
                  <span className="admin-bg-value" style={{ color: '#06b6d4' }}>
                    {stat.used}
                  </span>
                </div>
                <div className="admin-bg-stat-row">
                  <span className="admin-bg-label">Expired:</span>
                  <span className="admin-bg-value" style={{ color: '#ef4444' }}>
                    {stat.expired}
                  </span>
                </div>
              </div>
              <div className="admin-bg-total">Total: {stat.total}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Component Type Analysis */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Inventory by Component Type</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Component Type</th>
              <th>Available</th>
              <th>Reserved</th>
              <th>Used</th>
              <th>Expired</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {statsByComponent.map(stat => (
              <tr key={stat.componentType} className="admin-table-row">
                <td className="admin-table-cell">{stat.componentType}</td>
                <td className="admin-table-cell">
                  <span className="admin-badge-success">{stat.available}</span>
                </td>
                <td className="admin-table-cell">
                  <span className="admin-badge-warning">{stat.reserved}</span>
                </td>
                <td className="admin-table-cell">
                  <span className="admin-badge-info">{stat.used}</span>
                </td>
                <td className="admin-table-cell">
                  <span className="admin-badge-danger">{stat.expired}</span>
                </td>
                <td className="admin-table-cell font-semibold">{stat.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Recent Units */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Recent Inventory Additions</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Unit ID</th>
              <th>Blood Group</th>
              <th>Component</th>
              <th>Collection Date</th>
              <th>Expiry Date</th>
              <th>Status</th>
              <th>Hospital</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {recentUnits.map(unit => {
              const statusColor =
                unit.status === 'AVAILABLE'
                  ? '#4ade80'
                  : unit.status === 'RESERVED'
                    ? '#f97316'
                    : unit.status === 'USED'
                      ? '#06b6d4'
                      : '#ef4444'

              return (
                <tr key={unit.id} className="admin-table-row">
                  <td className="admin-table-cell font-mono text-sm">{unit.unitIdentifier}</td>
                  <td className="admin-table-cell">{unit.bloodGroup}</td>
                  <td className="admin-table-cell">{unit.componentType}</td>
                  <td className="admin-table-cell">{unit.collectionDate}</td>
                  <td className="admin-table-cell">{unit.expiryDate}</td>
                  <td className="admin-table-cell">
                    <span
                      className="admin-badge"
                      style={{
                        backgroundColor: `${statusColor}20`,
                        color: statusColor,
                      }}
                    >
                      {unit.status}
                    </span>
                  </td>
                  <td className="admin-table-cell">
                    {unit.hospitalId ? hospitalMap.get(unit.hospitalId) || 'Unknown' : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
