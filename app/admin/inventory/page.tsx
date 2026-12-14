import { desc, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Droplet, Plus } from 'lucide-react'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { inventoryUnits } from '@/lib/db/schema'

export const metadata = { title: 'Blood Inventory | Admin Dashboard | Hemo Orbit' }

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ bloodGroup?: string; status?: string }>
}) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') redirect('/login')

  const params = await searchParams
  const bloodGroup = params.bloodGroup || 'all'
  const statusFilter = params.status || 'all'

  let inventory: any[] = []
  
  try {
    inventory = await db.select().from(inventoryUnits).orderBy(desc(inventoryUnits.createdAt)).limit(200)

    if (bloodGroup !== 'all') {
      inventory = inventory.filter(i => i.bloodGroup === bloodGroup)
    }
    if (statusFilter !== 'all') {
      inventory = inventory.filter(i => i.status === statusFilter)
    }
  } catch (tableError) {
    // Table doesn't exist yet, use empty array
    inventory = []
  }

  try {

    const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    const stats = {
      total: inventory.length,
      available: inventory.filter(i => i.status === 'AVAILABLE').length,
      reserved: inventory.filter(i => i.status === 'RESERVED').length,
      used: inventory.filter(i => i.status === 'USED').length,
      expired: inventory.filter(i => i.status === 'EXPIRED').length,
    }

    return (
      <div className="admin-page">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.5rem',
          }}
        >
          <div className="admin-page-header">
            <h1>Blood Inventory</h1>
            <p>Monitor available blood units, usage, reservations and expiry</p>
          </div>
          <button className="admin-btn admin-btn-primary">
            <Plus size={18} /> Add Stock
          </button>
        </div>

        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="stat-label">Total Units</div>
            <div className="stat-value">{stats.total}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Available</div>
            <div className="stat-value" style={{ color: '#10b981' }}>{stats.available}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Reserved</div>
            <div className="stat-value" style={{ color: '#f59e0b' }}>{stats.reserved}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Used</div>
            <div className="stat-value" style={{ color: '#6b7280' }}>{stats.used}</div>
          </div>
          <div className="admin-stat-card">
            <div className="stat-label">Expired</div>
            <div className="stat-value" style={{ color: '#ef4444' }}>{stats.expired}</div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '1rem',
            marginBottom: '2rem',
          }}
        >
          {bloodGroups.map(group => {
            const units = inventory.filter(i => i.bloodGroup === group)
            return (
              <div
                key={group}
                style={{
                  padding: '1.5rem',
                  border: '1px solid var(--admin-border)',
                  borderRadius: '0.5rem',
                  backgroundColor: 'var(--admin-surface)',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    fontSize: '1.5rem',
                    fontWeight: 700,
                    color: '#dc2626',
                    marginBottom: '0.5rem',
                  }}
                >
                  {group}
                </div>
                <div style={{ fontSize: '0.875rem', color: 'var(--admin-text-secondary)' }}>
                  {units.length} unit{units.length !== 1 ? 's' : ''}
                </div>
              </div>
            )
          })}
        </div>

        <div className="admin-filters">
          <select
            defaultValue={bloodGroup}
            style={{
              padding: '0.5rem 1rem',
              border: '1px solid var(--admin-border)',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              cursor: 'pointer',
              backgroundColor: 'var(--admin-surface)',
            }}
          >
            <option value="all">All Blood Groups</option>
            {bloodGroups.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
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
            <option value="AVAILABLE">Available</option>
            <option value="RESERVED">Reserved</option>
            <option value="USED">Used</option>
            <option value="EXPIRED">Expired</option>
          </select>
        </div>

        <div className="admin-table-container">
          {inventory.length > 0 ? (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Unit ID</th>
                  <th>Blood Group</th>
                  <th>Collection Date</th>
                  <th>Expiry Date</th>
                  <th>Hospital</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((unit) => (
                  <tr key={unit.id}>
                    <td style={{ fontWeight: 500, fontFamily: 'monospace', fontSize: '0.875rem' }}>{unit.unitIdentifier}</td>
                    <td style={{ fontWeight: 600, color: '#dc2626' }}>{unit.bloodGroup}</td>
                    <td style={{ fontSize: '0.875rem' }}>{new Date(unit.collectionDate).toLocaleDateString()}</td>
                    <td style={{ fontSize: '0.875rem' }}>{new Date(unit.expiryDate).toLocaleDateString()}</td>
                    <td style={{ fontSize: '0.875rem' }}>{unit.collectionCentre || '-'}</td>
                    <td>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '0.25rem 0.5rem',
                          backgroundColor: unit.status === 'AVAILABLE' ? 'rgba(16, 185, 129, 0.1)' : unit.status === 'EXPIRED' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(107, 114, 128, 0.1)',
                          color: unit.status === 'AVAILABLE' ? '#065f46' : unit.status === 'EXPIRED' ? '#7f1d1d' : '#374151',
                          borderRadius: '0.25rem',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                        }}
                      >
                        {unit.status}
                      </span>
                    </td>
                    <td>
                      <a href="#" style={{ color: '#3b82f6', fontSize: '0.875rem', textDecoration: 'none' }}>Edit</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-secondary)' }}>
              <Droplet size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
              <p>No inventory units found</p>
            </div>
          )}
        </div>
      </div>
    )
  } catch (error) {
    console.error('Inventory page error:', error)
    return (
      <div className="admin-page">
        <div className="admin-page-header">
          <h1>Blood Inventory</h1>
          <p>Monitor available blood units, usage, reservations and expiry</p>
        </div>
        <div style={{ padding: '2rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderRadius: '0.5rem', color: '#7f1d1d' }}>
          <p>Unable to load inventory. Database table may not be initialized yet.</p>
        </div>
      </div>
    )
  }
}
