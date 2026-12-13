'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { auditLogs, user } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { desc } from 'drizzle-orm'

export default async function AuditLogsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/login')
  }
  if (!session.user.onboardingComplete) {
    redirect('/onboarding')
  }

  const logs = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.timestamp))

  const allUsers = await db.select().from(user)
  const userMap = new Map(allUsers.map(u => [u.id, u]))

  const stats = {
    totalActions: logs.length,
    lastDay: logs.filter(
      l =>
        l.timestamp &&
        new Date(l.timestamp).getTime() > Date.now() - 24 * 60 * 60 * 1000
    ).length,
    lastWeek: logs.filter(
      l =>
        l.timestamp &&
        new Date(l.timestamp).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000
    ).length,
  }

  const actionTypes: Record<string, number> = {}
  logs.forEach(l => {
    actionTypes[l.action] = (actionTypes[l.action] || 0) + 1
  })

  const actionArray = Object.entries(actionTypes)
    .map(([action, count]) => ({ action, count: count as number }))
    .sort((a, b) => b.count - a.count)

  const affectedRecordTypes: Record<string, number> = {}
  logs.forEach(l => {
    if (l.affectedRecordType) {
      affectedRecordTypes[l.affectedRecordType] = (affectedRecordTypes[l.affectedRecordType] || 0) + 1
    }
  })

  const recordTypeArray = Object.entries(affectedRecordTypes)
    .map(([type, count]) => ({ type, count: count as number }))
    .sort((a, b) => b.count - a.count)

  const recentLogs = logs.slice(0, 50)

  return (
    <div className="admin-audit-logs-page">
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Audit Logs</h1>
          <p>Administrative action tracking and compliance</p>
        </div>
        <div className="admin-page-actions">
          <button className="admin-btn admin-btn-secondary">Export Logs</button>
          <button className="admin-btn admin-btn-secondary">Generate Report</button>
        </div>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Actions</div>
          <div className="admin-stat-value">{stats.totalActions}</div>
          <div className="admin-stat-subtext">All time</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Last 24 Hours</div>
          <div className="admin-stat-value" style={{ color: '#06b6d4' }}>
            {stats.lastDay}
          </div>
          <div className="admin-stat-subtext">Recent activity</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Last 7 Days</div>
          <div className="admin-stat-value" style={{ color: '#a855f7' }}>
            {stats.lastWeek}
          </div>
          <div className="admin-stat-subtext">Weekly activity</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Active Admins</div>
          <div className="admin-stat-value" style={{ color: '#4ade80' }}>
            {new Set(logs.map(l => l.adminId)).size}
          </div>
          <div className="admin-stat-subtext">Unique admins</div>
        </div>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Action Types</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Action</th>
              <th>Count</th>
              <th>Percentage</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {actionArray.slice(0, 15).map(item => (
              <tr key={item.action} className="admin-table-row">
                <td className="admin-table-cell font-semibold font-mono">{item.action}</td>
                <td className="admin-table-cell">
                  <span className="admin-badge-info">{item.count}</span>
                </td>
                <td className="admin-table-cell">
                  {stats.totalActions > 0
                    ? Math.round((item.count / stats.totalActions) * 100)
                    : 0}
                  %
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Affected Record Types</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Record Type</th>
              <th>Count</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {recordTypeArray.map(item => (
              <tr key={item.type} className="admin-table-row">
                <td className="admin-table-cell font-semibold">{item.type}</td>
                <td className="admin-table-cell">
                  <span className="admin-badge-info">{item.count}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Recent Audit Log Entries</h2>
          <input
            type="text"
            placeholder="Search logs..."
            className="admin-search-input"
          />
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Timestamp</th>
              <th>Admin</th>
              <th>Action</th>
              <th>Record Type</th>
              <th>Reason</th>
              <th>IP Address</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {recentLogs.map(log => {
              const admin = userMap.get(log.adminId)

              return (
                <tr key={log.id} className="admin-table-row">
                  <td className="admin-table-cell text-sm">
                    {log.timestamp ? new Date(log.timestamp).toLocaleString() : '—'}
                  </td>
                  <td className="admin-table-cell font-semibold">{admin?.name || '—'}</td>
                  <td className="admin-table-cell">
                    <span className="admin-badge-info">{log.action}</span>
                  </td>
                  <td className="admin-table-cell text-sm">{log.affectedRecordType || '—'}</td>
                  <td className="admin-table-cell text-sm truncate max-w-xs">
                    {log.reason || 'No reason provided'}
                  </td>
                  <td className="admin-table-cell font-mono text-sm">{log.ipAddress || '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {logs.length > 50 && (
          <div className="admin-pagination">
            <p>Showing 50 of {logs.length} audit log entries</p>
          </div>
        )}
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Admin Activity by User</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Admin</th>
              <th>Total Actions</th>
              <th>Last Activity</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {Array.from(
              logs.reduce(
                (acc, log) => {
                  if (!acc.has(log.adminId)) {
                    acc.set(log.adminId, {
                      adminId: log.adminId,
                      count: 0,
                      lastActivity: log.timestamp,
                    })
                  }
                  const entry = acc.get(log.adminId)!
                  entry.count++
                  if (!entry.lastActivity || new Date(log.timestamp || 0) > new Date(entry.lastActivity)) {
                    entry.lastActivity = log.timestamp
                  }
                  return acc
                },
                new Map<string, { adminId: string; count: number; lastActivity: Date | null }>()
              ).values()
            )
              .sort((a, b) => b.count - a.count)
              .slice(0, 20)
              .map(entry => {
                const admin = userMap.get(entry.adminId)

                return (
                  <tr key={entry.adminId} className="admin-table-row">
                    <td className="admin-table-cell font-semibold">{admin?.name || '—'}</td>
                    <td className="admin-table-cell">
                      <span className="admin-badge-info">{entry.count}</span>
                    </td>
                    <td className="admin-table-cell text-sm">
                      {entry.lastActivity ? new Date(entry.lastActivity).toLocaleString() : '—'}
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
