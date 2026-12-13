'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { adminProfiles, user } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'

export default async function SettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/login')
  }
  if (!session.user.onboardingComplete) {
    redirect('/onboarding')
  }

  const currentUser = await db
    .select()
    .from(user)
    .where(eq(user.id, session.user.id))
    .then(res => res[0])

  const adminProfile = await db
    .select()
    .from(adminProfiles)
    .where(eq(adminProfiles.userId, session.user.id))
    .then(res => res[0])

  const allAdmins = await db.select().from(adminProfiles)

  const adminStats = {
    total: allAdmins.length,
    superAdmin: allAdmins.filter(a => a.adminLevel === 'SUPER_ADMIN').length,
    admin: allAdmins.filter(a => a.adminLevel === 'ADMIN').length,
    moderator: allAdmins.filter(a => a.adminLevel === 'MODERATOR').length,
    active: allAdmins.filter(a => a.status === 'ACTIVE').length,
  }

  return (
    <div className="admin-settings-page">
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Admin Settings</h1>
          <p>Configure admin profile and platform settings</p>
        </div>
      </div>

      {/* Admin Profile Section */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Your Profile</h2>
        </div>
        <div className="admin-profile-grid">
          <div className="admin-profile-card">
            <div className="admin-profile-header">
              <div className="admin-profile-avatar" style={{ width: '80px', height: '80px' }}>
                {currentUser?.name
                  ?.split(' ')
                  .map(n => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2)}
              </div>
              <div className="admin-profile-info">
                <div className="admin-profile-name">{currentUser?.name || 'Admin'}</div>
                <div className="admin-profile-email">{currentUser?.email}</div>
                <div className="admin-profile-role" style={{ color: '#c62828', marginTop: '0.5rem' }}>
                  {adminProfile?.adminLevel || 'Administrator'}
                </div>
              </div>
            </div>
            <div className="admin-profile-details">
              <div className="admin-profile-row">
                <span className="admin-profile-label">Status:</span>
                <span
                  className="admin-badge"
                  style={{
                    backgroundColor: adminProfile?.status === 'ACTIVE' ? '#4ade8020' : '#94a3b820',
                    color: adminProfile?.status === 'ACTIVE' ? '#4ade80' : '#64748b',
                  }}
                >
                  {adminProfile?.status || 'ACTIVE'}
                </span>
              </div>
              <div className="admin-profile-row">
                <span className="admin-profile-label">Member Since:</span>
                <span>
                  {currentUser?.createdAt
                    ? new Date(currentUser.createdAt).toLocaleDateString()
                    : '—'}
                </span>
              </div>
            </div>
            <button className="admin-btn admin-btn-secondary" style={{ width: '100%', marginTop: '1rem' }}>
              Edit Profile
            </button>
          </div>

          <div className="admin-settings-card">
            <div className="admin-settings-title">Account Security</div>
            <div className="admin-settings-items">
              <div className="admin-settings-item">
                <span className="admin-settings-label">Password</span>
                <button className="admin-btn admin-btn-small admin-btn-secondary">
                  Change Password
                </button>
              </div>
              <div className="admin-settings-item">
                <span className="admin-settings-label">Email</span>
                <span style={{ fontSize: '0.875rem', color: '#64748b' }}>{currentUser?.email}</span>
              </div>
              <div className="admin-settings-item">
                <span className="admin-settings-label">Session Duration</span>
                <span style={{ fontSize: '0.875rem', color: '#64748b' }}>30 minutes</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Admin Management Section */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Administrator Management</h2>
        </div>
        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="admin-stat-label">Total Admins</div>
            <div className="admin-stat-value">{adminStats.total}</div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Super Admins</div>
            <div className="admin-stat-value" style={{ color: '#c62828' }}>
              {adminStats.superAdmin}
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Admins</div>
            <div className="admin-stat-value" style={{ color: '#06b6d4' }}>
              {adminStats.admin}
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Active Admins</div>
            <div className="admin-stat-value" style={{ color: '#4ade80' }}>
              {adminStats.active}
            </div>
          </div>
        </div>
      </div>

      {/* Admin Levels */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Admin Levels</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Level</th>
              <th>Description</th>
              <th>Count</th>
              <th>Permissions</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            <tr className="admin-table-row">
              <td className="admin-table-cell font-semibold">SUPER_ADMIN</td>
              <td className="admin-table-cell">Full platform access</td>
              <td className="admin-table-cell">
                <span className="admin-badge-info">{adminStats.superAdmin}</span>
              </td>
              <td className="admin-table-cell text-sm">All actions, user management</td>
            </tr>
            <tr className="admin-table-row">
              <td className="admin-table-cell font-semibold">ADMIN</td>
              <td className="admin-table-cell">Standard admin privileges</td>
              <td className="admin-table-cell">
                <span className="admin-badge-info">{adminStats.admin}</span>
              </td>
              <td className="admin-table-cell text-sm">Operations, analytics, reports</td>
            </tr>
            <tr className="admin-table-row">
              <td className="admin-table-cell font-semibold">MODERATOR</td>
              <td className="admin-table-cell">Limited moderation access</td>
              <td className="admin-table-cell">
                <span className="admin-badge-info">{adminStats.moderator}</span>
              </td>
              <td className="admin-table-cell text-sm">View only, support tickets</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Platform Settings */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Platform Settings</h2>
        </div>
        <div className="admin-settings-grid">
          <div className="admin-settings-card">
            <div className="admin-settings-title">General</div>
            <div className="admin-settings-items">
              <div className="admin-settings-item">
                <span className="admin-settings-label">Platform Name</span>
                <span style={{ fontSize: '0.875rem', color: '#64748b' }}>Hemo Orbit</span>
              </div>
              <div className="admin-settings-item">
                <span className="admin-settings-label">Version</span>
                <span style={{ fontSize: '0.875rem', color: '#64748b' }}>5.2</span>
              </div>
              <div className="admin-settings-item">
                <span className="admin-settings-label">Environment</span>
                <span style={{ fontSize: '0.875rem', color: '#64748b' }}>Production</span>
              </div>
            </div>
          </div>

          <div className="admin-settings-card">
            <div className="admin-settings-title">Blood Donation</div>
            <div className="admin-settings-items">
              <div className="admin-settings-item">
                <span className="admin-settings-label">Min Donation Interval</span>
                <span style={{ fontSize: '0.875rem', color: '#64748b' }}>56 days</span>
              </div>
              <div className="admin-settings-item">
                <span className="admin-settings-label">Standard Units</span>
                <span style={{ fontSize: '0.875rem', color: '#64748b' }}>450 mL</span>
              </div>
              <div className="admin-settings-item">
                <span className="admin-settings-label">Blood Group Verification</span>
                <span style={{ fontSize: '0.875rem', color: '#64748b' }}>Required</span>
              </div>
            </div>
          </div>

          <div className="admin-settings-card">
            <div className="admin-settings-title">Notifications</div>
            <div className="admin-settings-items">
              <div className="admin-settings-item">
                <span className="admin-settings-label">Emergency Alerts</span>
                <span className="admin-badge-success">Enabled</span>
              </div>
              <div className="admin-settings-item">
                <span className="admin-settings-label">Request Notifications</span>
                <span className="admin-badge-success">Enabled</span>
              </div>
              <div className="admin-settings-item">
                <span className="admin-settings-label">Admin Reports</span>
                <span className="admin-badge-success">Enabled</span>
              </div>
            </div>
          </div>

          <div className="admin-settings-card">
            <div className="admin-settings-title">Security</div>
            <div className="admin-settings-items">
              <div className="admin-settings-item">
                <span className="admin-settings-label">Session Duration</span>
                <span style={{ fontSize: '0.875rem', color: '#64748b' }}>30 minutes</span>
              </div>
              <div className="admin-settings-item">
                <span className="admin-settings-label">Password Policy</span>
                <span style={{ fontSize: '0.875rem', color: '#64748b' }}>Strong</span>
              </div>
              <div className="admin-settings-item">
                <span className="admin-settings-label">Audit Logging</span>
                <span className="admin-badge-success">Enabled</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Backup & Maintenance */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Backup & Maintenance</h2>
        </div>
        <div className="admin-maintenance-grid">
          <div className="admin-maintenance-card">
            <div className="admin-maintenance-title">Database Backup</div>
            <div className="admin-maintenance-info">Last backup: 2 hours ago</div>
            <button className="admin-btn admin-btn-secondary" style={{ width: '100%' }}>
              Backup Now
            </button>
          </div>
          <div className="admin-maintenance-card">
            <div className="admin-maintenance-title">System Health</div>
            <div className="admin-maintenance-info">Status: Healthy</div>
            <button className="admin-btn admin-btn-secondary" style={{ width: '100%' }}>
              Run Diagnostics
            </button>
          </div>
          <div className="admin-maintenance-card">
            <div className="admin-maintenance-title">Cache Management</div>
            <div className="admin-maintenance-info">Cache size: 2.4 MB</div>
            <button className="admin-btn admin-btn-secondary" style={{ width: '100%' }}>
              Clear Cache
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
