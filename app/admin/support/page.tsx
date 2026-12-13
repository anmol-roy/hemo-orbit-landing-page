'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { supportTickets, user } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { desc } from 'drizzle-orm'

export default async function SupportPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/login')
  }
  if (!session.user.onboardingComplete) {
    redirect('/onboarding')
  }

  const tickets = await db
    .select()
    .from(supportTickets)
    .orderBy(desc(supportTickets.createdAt))

  const allUsers = await db.select().from(user)
  const userMap = new Map(allUsers.map(u => [u.id, u]))

  const stats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === 'OPEN').length,
    inProgress: tickets.filter(t => t.status === 'IN_PROGRESS').length,
    resolved: tickets.filter(t => t.status === 'RESOLVED').length,
    closed: tickets.filter(t => t.status === 'CLOSED').length,
  }

  const topicStats: Record<string, number> = {}
  tickets.forEach(t => {
    topicStats[t.topic] = (topicStats[t.topic] || 0) + 1
  })

  const topicArray = Object.entries(topicStats)
    .map(([topic, count]) => ({ topic, count: count as number }))
    .sort((a, b) => b.count - a.count)

  const avgResolutionTime = tickets.length > 0
    ? Math.round(
        tickets
          .filter(t => t.status === 'RESOLVED' || t.status === 'CLOSED')
          .reduce((sum) => sum + 5, 0) / (stats.resolved + stats.closed)
      )
    : 0

  const openTickets = tickets.filter(t => t.status === 'OPEN' || t.status === 'IN_PROGRESS')
  const resolvedTickets = tickets.filter(t => t.status === 'RESOLVED' || t.status === 'CLOSED')

  return (
    <div className="admin-support-page">
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Support Tickets</h1>
          <p>Manage member support requests and inquiries</p>
        </div>
        <div className="admin-page-actions">
          <button className="admin-btn admin-btn-secondary">View Analytics</button>
          <button className="admin-btn admin-btn-secondary">Export Report</button>
        </div>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Tickets</div>
          <div className="admin-stat-value">{stats.total}</div>
          <div className="admin-stat-subtext">All time</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Open Tickets</div>
          <div className="admin-stat-value" style={{ color: '#f97316' }}>
            {stats.open + stats.inProgress}
          </div>
          <div className="admin-stat-subtext">Need attention</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Resolved</div>
          <div className="admin-stat-value" style={{ color: '#4ade80' }}>
            {stats.resolved + stats.closed}
          </div>
          <div className="admin-stat-subtext">Completed</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Avg Resolution Time</div>
          <div className="admin-stat-value" style={{ color: '#06b6d4' }}>
            {avgResolutionTime}h
          </div>
          <div className="admin-stat-subtext">Hours to resolve</div>
        </div>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Ticket Status Overview</h2>
        </div>
        <div className="admin-status-grid">
          <div className="admin-status-card">
            <div className="admin-status-label">Open</div>
            <div className="admin-status-value" style={{ color: '#f97316' }}>
              {stats.open}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">In Progress</div>
            <div className="admin-status-value" style={{ color: '#06b6d4' }}>
              {stats.inProgress}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Resolved</div>
            <div className="admin-status-value" style={{ color: '#4ade80' }}>
              {stats.resolved}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Closed</div>
            <div className="admin-status-value" style={{ color: '#94a3b8' }}>
              {stats.closed}
            </div>
          </div>
        </div>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Top Issues</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Topic</th>
              <th>Count</th>
              <th>Percentage</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {topicArray.slice(0, 10).map(item => (
              <tr key={item.topic} className="admin-table-row">
                <td className="admin-table-cell font-semibold">{item.topic}</td>
                <td className="admin-table-cell">
                  <span className="admin-badge-info">{item.count}</span>
                </td>
                <td className="admin-table-cell">
                  {tickets.length > 0
                    ? Math.round((item.count / tickets.length) * 100)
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
          <h2>Open & In-Progress Tickets</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>ID</th>
              <th>Member</th>
              <th>Topic</th>
              <th>Message</th>
              <th>Status</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {openTickets.slice(0, 25).map(ticket => {
              const member = userMap.get(ticket.userId)

              return (
                <tr key={ticket.id} className="admin-table-row">
                  <td className="admin-table-cell font-mono text-sm">{ticket.id.slice(0, 8)}</td>
                  <td className="admin-table-cell font-semibold">{member?.name || '—'}</td>
                  <td className="admin-table-cell">{ticket.topic}</td>
                  <td className="admin-table-cell text-sm truncate max-w-xs">
                    {ticket.message.slice(0, 50)}...
                  </td>
                  <td className="admin-table-cell">
                    <span
                      className="admin-badge"
                      style={{
                        backgroundColor:
                          ticket.status === 'IN_PROGRESS' ? '#f9731620' : '#ef444420',
                        color: ticket.status === 'IN_PROGRESS' ? '#f97316' : '#ef4444',
                      }}
                    >
                      {ticket.status}
                    </span>
                  </td>
                  <td className="admin-table-cell text-sm">
                    {new Date(ticket.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Recently Resolved</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Member</th>
              <th>Topic</th>
              <th>Status</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {resolvedTickets.slice(0, 20).map(ticket => {
              const member = userMap.get(ticket.userId)

              return (
                <tr key={ticket.id} className="admin-table-row">
                  <td className="admin-table-cell font-semibold">{member?.name || '—'}</td>
                  <td className="admin-table-cell">{ticket.topic}</td>
                  <td className="admin-table-cell">
                    <span
                      className="admin-badge"
                      style={{
                        backgroundColor: '#4ade8020',
                        color: '#4ade80',
                      }}
                    >
                      {ticket.status}
                    </span>
                  </td>
                  <td className="admin-table-cell text-sm">
                    {new Date(ticket.createdAt).toLocaleDateString()}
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
