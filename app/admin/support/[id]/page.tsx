'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, Send, MessageSquare, Loader, AlertCircle, Check } from 'lucide-react'
import Link from 'next/link'

interface Ticket {
  id: string
  memberName: string
  email: string
  topic: string
  message: string
  category: string
  priority: string
  status: string
  createdAt: string
  updatedAt: string
  resolvedAt?: string
  userId: string
}

interface Reply {
  id: string
  message: string
  isAdmin: boolean
  userId: string
  createdAt: string
  userName?: string
  userEmail?: string
}

interface TicketDetail {
  ticket: Ticket
  replies: Reply[]
}

export default function TicketDetailPage({ params }: { params: { id: string } }) {
  const [ticketData, setTicketData] = useState<TicketDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [replyText, setReplyText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [ticketStatus, setTicketStatus] = useState('')
  const [ticketPriority, setTicketPriority] = useState('')

  useEffect(() => {
    const fetchTicket = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/admin/support/${params.id}`)
        if (!response.ok) throw new Error('Failed to fetch ticket')
        const data = await response.json()
        setTicketData(data)
        setTicketStatus(data.ticket.status)
        setTicketPriority(data.ticket.priority)
      } catch (error) {
        setMessage({
          type: 'error',
          text: error instanceof Error ? error.message : 'Failed to load ticket',
        })
      } finally {
        setLoading(false)
      }
    }
    fetchTicket()
  }, [params.id])

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!replyText.trim()) return

    try {
      setSubmitting(true)
      const response = await fetch(`/api/admin/support/${params.id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: replyText.trim() }),
      })

      if (!response.ok) throw new Error('Failed to send reply')

      const newReply = await response.json()
      setTicketData(prev => {
        if (!prev) return null
        return {
          ...prev,
          replies: [...prev.replies, newReply],
          ticket: { ...prev.ticket, updatedAt: new Date().toISOString() },
        }
      })

      setReplyText('')
      setMessage({ type: 'success', text: 'Reply sent successfully' })
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to send reply',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    try {
      const response = await fetch(`/api/admin/support/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) throw new Error('Failed to update status')

      setTicketStatus(newStatus)
      setTicketData(prev => {
        if (!prev) return null
        return {
          ...prev,
          ticket: { ...prev.ticket, status: newStatus, updatedAt: new Date().toISOString() },
        }
      })

      setMessage({ type: 'success', text: 'Ticket status updated' })
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'Failed to update status',
      })
    }
  }

  const handlePriorityChange = async (newPriority: string) => {
    try {
      const response = await fetch(`/api/admin/support/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: newPriority }),
      })

      if (!response.ok) throw new Error('Failed to update priority')

      setTicketPriority(newPriority)
      setTicketData(prev => {
        if (!prev) return null
        return {
          ...prev,
          ticket: { ...prev.ticket, priority: newPriority },
        }
      })

      setMessage({ type: 'success', text: 'Ticket priority updated' })
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'Failed to update priority',
      })
    }
  }

  if (loading) {
    return (
      <div className="admin-page">
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
          <Loader size={32} style={{ animation: 'spin 1s linear infinite' }} />
        </div>
      </div>
    )
  }

  if (!ticketData) {
    return (
      <div className="admin-page">
        <div style={{ padding: '2rem', textAlign: 'center', color: '#7f1d1d' }}>
          <AlertCircle size={40} style={{ margin: '0 auto 1rem' }} />
          <p>Ticket not found</p>
        </div>
      </div>
    )
  }

  const { ticket, replies } = ticketData

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN':
        return '#ef4444'
      case 'IN_PROGRESS':
        return '#f59e0b'
      case 'RESOLVED':
        return '#10b981'
      case 'CLOSED':
        return '#6b7280'
      default:
        return '#3b82f6'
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

  return (
    <div className="admin-page">
      {/* Header with Back Button */}
      <div style={{ marginBottom: '1.5rem' }}>
        <Link
          href="/admin/support"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            color: '#3b82f6',
            textDecoration: 'none',
            marginBottom: '1rem',
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          <ArrowLeft size={16} /> Back to Tickets
        </Link>
        <h1 style={{ marginBottom: '0.5rem' }}>Ticket #{ticket.id.substring(0, 8)}</h1>
        <p style={{ color: 'var(--admin-text-secondary)', fontSize: '0.875rem' }}>
          {ticket.topic}
        </p>
      </div>

      {message && (
        <div
          style={{
            padding: '1rem',
            marginBottom: '1.5rem',
            borderRadius: '0.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            backgroundColor:
              message.type === 'success'
                ? 'rgba(16, 185, 129, 0.1)'
                : 'rgba(239, 68, 68, 0.1)',
            color: message.type === 'success' ? '#065f46' : '#7f1d1d',
            border: `1px solid ${message.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
          }}
        >
          {message.type === 'success' ? (
            <Check size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '2rem' }}>
        {/* Main Content */}
        <div>
          {/* Ticket Details */}
          <div className="admin-card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1rem' }}>Ticket Details</h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '1rem',
              }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Member Name
                </label>
                <p style={{ fontSize: '0.875rem' }}>{ticket.memberName || 'N/A'}</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Email
                </label>
                <p style={{ fontSize: '0.875rem', wordBreak: 'break-word' }}>{ticket.email}</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Category
                </label>
                <p style={{ fontSize: '0.875rem' }}>{ticket.category}</p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
                  Created
                </label>
                <p style={{ fontSize: '0.875rem' }}>
                  {new Date(ticket.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>
          </div>

          {/* Original Message */}
          <div className="admin-card" style={{ marginBottom: '2rem', backgroundColor: 'rgba(107, 114, 128, 0.05)' }}>
            <h3 style={{ marginBottom: '1rem' }}>Original Message</h3>
            <p style={{ lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
              {ticket.message}
            </p>
          </div>

          {/* Conversation History */}
          <div className="admin-card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>Conversation</h2>
            {replies.length > 0 ? (
              <div style={{ display: 'grid', gap: '1rem', marginBottom: '1.5rem' }}>
                {replies.map((reply) => (
                  <div
                    key={reply.id}
                    style={{
                      padding: '1rem',
                      borderRadius: '0.5rem',
                      backgroundColor: reply.isAdmin ? 'rgba(59, 130, 246, 0.05)' : 'rgba(107, 114, 128, 0.05)',
                      borderLeft: `4px solid ${reply.isAdmin ? '#3b82f6' : '#6b7280'}`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>
                        {reply.isAdmin ? '👤 Admin' : '💬 ' + reply.userName}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>
                        {new Date(reply.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                    <p style={{ lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '0.875rem' }}>
                      {reply.message}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: 'var(--admin-text-secondary)', padding: '2rem' }}>
                No replies yet. Send the first reply below.
              </p>
            )}

            {/* Reply Form */}
            {ticket.status !== 'CLOSED' && (
              <form onSubmit={handleSendReply} style={{ display: 'grid', gap: '1rem' }}>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      marginBottom: '0.5rem',
                      color: 'var(--admin-text-secondary)',
                    }}
                  >
                    Your Reply
                  </label>
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type your response here..."
                    style={{
                      width: '100%',
                      minHeight: '120px',
                      padding: '0.75rem',
                      border: '1px solid var(--admin-border)',
                      borderRadius: '0.5rem',
                      fontFamily: 'inherit',
                      fontSize: '0.875rem',
                      resize: 'vertical',
                      color: 'var(--admin-text)',
                    }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting || !replyText.trim()}
                  className="admin-btn admin-btn-primary"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    opacity: submitting || !replyText.trim() ? 0.6 : 1,
                    cursor: submitting || !replyText.trim() ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submitting ? (
                    <>
                      <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      Send Reply
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Status Control */}
          <div className="admin-card" style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
              Status
            </label>
            <select
              value={ticketStatus}
              onChange={(e) => handleStatusChange(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid var(--admin-border)',
                borderRadius: '0.5rem',
                backgroundColor: 'var(--admin-surface)',
                color: 'var(--admin-text)',
                fontSize: '0.875rem',
                cursor: 'pointer',
              }}
            >
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>
            <div
              style={{
                marginTop: '0.5rem',
                display: 'inline-block',
                padding: '0.25rem 0.75rem',
                backgroundColor: `${getStatusColor(ticketStatus)}20`,
                color: getStatusColor(ticketStatus),
                borderRadius: '0.25rem',
                fontSize: '0.75rem',
                fontWeight: 600,
              }}
            >
              {ticketStatus}
            </div>
          </div>

          {/* Priority Control */}
          <div className="admin-card" style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-secondary)', marginBottom: '0.5rem' }}>
              Priority
            </label>
            <select
              value={ticketPriority}
              onChange={(e) => handlePriorityChange(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid var(--admin-border)',
                borderRadius: '0.5rem',
                backgroundColor: 'var(--admin-surface)',
                color: 'var(--admin-text)',
                fontSize: '0.875rem',
                cursor: 'pointer',
              }}
            >
              <option value="LOW">Low</option>
              <option value="NORMAL">Normal</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
            <div
              style={{
                marginTop: '0.5rem',
                display: 'inline-block',
                padding: '0.25rem 0.75rem',
                backgroundColor: `${getPriorityColor(ticketPriority)}20`,
                color: getPriorityColor(ticketPriority),
                borderRadius: '0.25rem',
                fontSize: '0.75rem',
                fontWeight: 600,
              }}
            >
              {ticketPriority}
            </div>
          </div>

          {/* Quick Stats */}
          <div className="admin-card">
            <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem' }}>Stats</h3>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Replies</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{replies.length}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Time Open</div>
                <div style={{ fontSize: '0.875rem' }}>
                  {Math.floor(
                    (new Date().getTime() - new Date(ticket.createdAt).getTime()) /
                      (1000 * 60 * 60)
                  )}{' '}
                  hours
                </div>
              </div>
              {ticket.resolvedAt && (
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-secondary)' }}>Resolved</div>
                  <div style={{ fontSize: '0.875rem' }}>
                    {new Date(ticket.resolvedAt).toLocaleDateString()}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  )
}
