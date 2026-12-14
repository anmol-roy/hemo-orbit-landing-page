import { desc, eq, ilike, and, or } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Search, ChevronRight, MessageSquare, AlertCircle, Clock, CheckCircle, Filter, Plus } from 'lucide-react'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { supportTickets, user } from '@/lib/db/schema'

export const metadata = { title: 'Support Tickets | Admin Dashboard | Hemo Orbit' }

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; priority?: string; category?: string }>
}) {
  // Server-side admin authorization
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') redirect('/login')

  const params = await searchParams
  const search = params.search || ''
  const statusFilter = params.status || 'all'
  const priorityFilter = params.priority || 'all'
  const categoryFilter = params.category || 'all'

  // Build where conditions
  const conditions: any[] = []

  if (search) {
    conditions.push(
      or(
        ilike(supportTickets.id, `%${search}%`),
        ilike(supportTickets.email, `%${search}%`),
        ilike(supportTickets.memberName || '', `%${search}%`),
        ilike(supportTickets.topic, `%${search}%`)
      )
    )
  }

  if (statusFilter !== 'all') {
    conditions.push(eq(supportTickets.status, statusFilter))
  }

  if (priorityFilter !== 'all') {
    conditions.push(eq(supportTickets.priority, priorityFilter))
  }

  if (categoryFilter !== 'all') {
    conditions.push(eq(supportTickets.category, categoryFilter))
  }

  // Fetch tickets
  const tickets = await db
    .select()
    .from(supportTickets)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(supportTickets.updatedAt))
    .limit(100)

  // Calculate statistics
  const allTickets = await db.select().from(supportTickets)
  const stats = {
    total: allTickets.length,
    open: allTickets.filter(t => t.status === 'OPEN').length,
    inProgress: allTickets.filter(t => t.status === 'IN_PROGRESS').length,
    resolved: allTickets.filter(t => t.status === 'RESOLVED').length,
    high: allTickets.filter(t => t.priority === 'HIGH' || t.priority === 'URGENT').length,
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'OPEN':
        return <AlertCircle size={16} style={{ color: '#ef4444' }} />
      case 'IN_PROGRESS':
        return <Clock size={16} style={{ color: '#f59e0b' }} />
      case 'RESOLVED':
        return <CheckCircle size={16} style={{ color: '#10b981' }} />
      case 'CLOSED':
        return <CheckCircle size={16} style={{ color: '#6b7280' }} />
      default:
        return null
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT':
        return '#dc2626'
      case 'HIGH':
        return '#f59e0b'
      case 'NORMAL':
        return '#3b82f6'
      case 'LOW':
        return '#6b7280'
      default:
        return '#3b82f6'
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'URGENT':
        return 'rgba(220, 38, 38, 0.1)'
      case 'TECHNICAL':
        return 'rgba(59, 130, 246, 0.1)'
      case 'DONATION':
        return 'rgba(16, 185, 129, 0.1)'
      case 'GENERAL':
        return 'rgba(107, 114, 128, 0.1)'
      default:
        return 'rgba(107, 114, 128, 0.1)'
    }
  }

  return (
    <div className="admin-page">
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
        }}
      >
        <div className="admin-page-header">
          <h1>Support & Helpdesk</h1>
          <p>Manage member support requests, resolve issues and track communication</p>
        </div>
        <button
          className="admin-btn admin-btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Plus size={18} /> New Ticket
        </button>
      </div>

      {/* Summary Cards */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="stat-label">Total Tickets</div>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">Open</div>
          <div className="stat-value" style={{ color: '#ef4444' }}>{stats.open}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value" style={{ color: '#f59e0b' }}>{stats.inProgress}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">Resolved</div>
          <div className="stat-value" style={{ color: '#10b981' }}>{stats.resolved}</div>
        </div>
        <div className="admin-stat-card">
          <div className="stat-label">High Priority</div>
          <div className="stat-value" style={{ color: '#dc2626' }}>{stats.high}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="admin-filters" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            placeholder="Search tickets..."
            defaultValue={search}
            style={{
              width: '100%',
              padding: '0.5rem 1rem 0.5rem 2.5rem',
              border: '1px solid var(--admin-border)',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
            }}
          />
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: '0.75rem',
              top: '50%',
              transform: 'translateY(-50%)',
              opacity: 0.5,
            }}
          />
        </div>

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
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </select>

        <select
          defaultValue={priorityFilter}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid var(--admin-border)',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            cursor: 'pointer',
            backgroundColor: 'var(--admin-surface)',
          }}
        >
          <option value="all">All Priorities</option>
          <option value="URGENT">Urgent</option>
          <option value="HIGH">High</option>
          <option value="NORMAL">Normal</option>
          <option value="LOW">Low</option>
        </select>

        <select
          defaultValue={categoryFilter}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid var(--admin-border)',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            cursor: 'pointer',
            backgroundColor: 'var(--admin-surface)',
          }}
        >
          <option value="all">All Categories</option>
          <option value="GENERAL">General</option>
          <option value="TECHNICAL">Technical</option>
          <option value="DONATION">Donation</option>
          <option value="URGENT">Urgent</option>
        </select>
      </div>

      {/* Tickets Table */}
      <div className="admin-table-container">
        {tickets.length > 0 ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ticket ID</th>
                <th>Member</th>
                <th>Topic</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Created</th>
                <th>Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id}>
                  <td style={{ fontWeight: 500, fontFamily: 'monospace', fontSize: '0.875rem' }}>
                    {ticket.id.substring(0, 8)}
                  </td>
                  <td style={{ fontSize: '0.875rem' }}>{ticket.memberName || ticket.email}</td>
                  <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '0.25rem 0.75rem',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        color: '#1e40af',
                        borderRadius: '0.25rem',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                      }}
                      title={ticket.topic}
                    >
                      {ticket.topic}
                    </span>
                  </td>
                  <td>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '0.25rem 0.75rem',
                        backgroundColor: getCategoryColor(ticket.category),
                        borderRadius: '0.25rem',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                      }}
                    >
                      {ticket.category}
                    </span>
                  </td>
                  <td>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '0.25rem 0.75rem',
                        backgroundColor: `${getPriorityColor(ticket.priority)}20`,
                        color: getPriorityColor(ticket.priority),
                        borderRadius: '0.25rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                      }}
                    >
                      {ticket.priority}
                    </span>
                  </td>
                  <td>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        fontSize: '0.875rem',
                      }}
                    >
                      {getStatusIcon(ticket.status)}
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '0.25rem 0.5rem',
                          borderRadius: '0.25rem',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                        }}
                      >
                        {ticket.status}
                      </span>
                    </div>
                  </td>
                  <td style={{ fontSize: '0.875rem', color: 'var(--admin-text-secondary)', whiteSpace: 'nowrap' }}>
                    {new Date(ticket.createdAt).toLocaleDateString()}
                  </td>
                  <td style={{ fontSize: '0.875rem', color: 'var(--admin-text-secondary)', whiteSpace: 'nowrap' }}>
                    {new Date(ticket.updatedAt).toLocaleDateString()}
                  </td>
                  <td>
                    <a
                      href={`/admin/support/${ticket.id}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        color: '#3b82f6',
                        fontSize: '0.875rem',
                        textDecoration: 'none',
                      }}
                    >
                      View <ChevronRight size={14} />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div
            style={{
              padding: '2rem',
              textAlign: 'center',
              color: 'var(--admin-text-secondary)',
            }}
          >
            <MessageSquare size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
            <p>No support tickets found</p>
          </div>
        )}
      </div>
    </div>
  )
}
