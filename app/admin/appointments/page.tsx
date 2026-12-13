'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { appointments, user, donationCamps } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { desc } from 'drizzle-orm'

export default async function AppointmentsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/login')
  }
  if (!session.user.onboardingComplete) {
    redirect('/onboarding')
  }

  const allAppointments = await db
    .select()
    .from(appointments)
    .orderBy(desc(appointments.appointmentDate))

  const allUsers = await db.select().from(user)
  const camps = await db.select().from(donationCamps)

  const userMap = new Map(allUsers.map(u => [u.id, u]))
  const campMap = new Map(camps.map(c => [c.id, c.name]))

  const stats = {
    totalAppointments: allAppointments.length,
    pending: allAppointments.filter(a => a.status === 'PENDING').length,
    approved: allAppointments.filter(a => a.status === 'APPROVED').length,
    attended: allAppointments.filter(a => a.status === 'ATTENDED').length,
    missed: allAppointments.filter(a => a.status === 'MISSED').length,
  }

  const appointmentsByStatus = {
    pending: allAppointments.filter(a => a.status === 'PENDING').length,
    approved: allAppointments.filter(a => a.status === 'APPROVED').length,
    attended: allAppointments.filter(a => a.status === 'ATTENDED').length,
    missed: allAppointments.filter(a => a.status === 'MISSED').length,
    cancelled: allAppointments.filter(a => a.status === 'CANCELLED').length,
  }

  const attendanceRate =
    stats.attended + stats.missed > 0
      ? Math.round((stats.attended / (stats.attended + stats.missed)) * 100)
      : 0

  const upcomingAppointments = allAppointments
    .filter(a => new Date(a.appointmentDate) > new Date())
    .slice(0, 25)

  const pastAppointments = allAppointments
    .filter(a => new Date(a.appointmentDate) <= new Date())
    .slice(0, 25)

  return (
    <div className="admin-appointments-page">
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Appointments</h1>
          <p>Schedule and manage donation appointments</p>
        </div>
        <div className="admin-page-actions">
          <button className="admin-btn admin-btn-secondary">Create Appointment</button>
          <button className="admin-btn admin-btn-secondary">View Calendar</button>
        </div>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Appointments</div>
          <div className="admin-stat-value">{stats.totalAppointments}</div>
          <div className="admin-stat-subtext">All time</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Pending Approval</div>
          <div className="admin-stat-value" style={{ color: '#f97316' }}>
            {stats.pending}
          </div>
          <div className="admin-stat-subtext">Awaiting review</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Attendance Rate</div>
          <div className="admin-stat-value" style={{ color: '#4ade80' }}>
            {attendanceRate}%
          </div>
          <div className="admin-stat-subtext">Completed vs missed</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Attended</div>
          <div className="admin-stat-value" style={{ color: '#06b6d4' }}>
            {stats.attended}
          </div>
          <div className="admin-stat-subtext">Completed appointments</div>
        </div>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Appointment Status</h2>
        </div>
        <div className="admin-status-grid">
          <div className="admin-status-card">
            <div className="admin-status-label">Pending</div>
            <div className="admin-status-value" style={{ color: '#f97316' }}>
              {appointmentsByStatus.pending}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Approved</div>
            <div className="admin-status-value" style={{ color: '#06b6d4' }}>
              {appointmentsByStatus.approved}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Attended</div>
            <div className="admin-status-value" style={{ color: '#4ade80' }}>
              {appointmentsByStatus.attended}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Missed</div>
            <div className="admin-status-value" style={{ color: '#ef4444' }}>
              {appointmentsByStatus.missed}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Cancelled</div>
            <div className="admin-status-value" style={{ color: '#94a3b8' }}>
              {appointmentsByStatus.cancelled}
            </div>
          </div>
        </div>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Upcoming Appointments</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Member</th>
              <th>Venue</th>
              <th>Appointment Date</th>
              <th>Camp</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {upcomingAppointments.map(apt => {
              const member = userMap.get(apt.memberId)
              const campName = apt.campId ? campMap.get(apt.campId) : null

              return (
                <tr key={apt.id} className="admin-table-row">
                  <td className="admin-table-cell font-semibold">{member?.name || '—'}</td>
                  <td className="admin-table-cell text-sm">{apt.venueOrCentre}</td>
                  <td className="admin-table-cell text-sm">
                    {new Date(apt.appointmentDate).toLocaleString()}
                  </td>
                  <td className="admin-table-cell text-sm">{campName || '—'}</td>
                  <td className="admin-table-cell">
                    <span
                      className="admin-badge"
                      style={{
                        backgroundColor:
                          apt.status === 'APPROVED'
                            ? '#4ade8020'
                            : apt.status === 'PENDING'
                              ? '#f9731620'
                              : '#94a3b820',
                        color:
                          apt.status === 'APPROVED'
                            ? '#4ade80'
                            : apt.status === 'PENDING'
                              ? '#f97316'
                              : '#64748b',
                      }}
                    >
                      {apt.status}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Past Appointments</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Member</th>
              <th>Venue</th>
              <th>Appointment Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {pastAppointments.map(apt => {
              const member = userMap.get(apt.memberId)

              return (
                <tr key={apt.id} className="admin-table-row">
                  <td className="admin-table-cell font-semibold">{member?.name || '—'}</td>
                  <td className="admin-table-cell text-sm">{apt.venueOrCentre}</td>
                  <td className="admin-table-cell text-sm">
                    {new Date(apt.appointmentDate).toLocaleString()}
                  </td>
                  <td className="admin-table-cell">
                    <span
                      className="admin-badge"
                      style={{
                        backgroundColor:
                          apt.status === 'ATTENDED'
                            ? '#4ade8020'
                            : apt.status === 'MISSED'
                              ? '#ef444420'
                              : '#94a3b820',
                        color:
                          apt.status === 'ATTENDED'
                            ? '#4ade80'
                            : apt.status === 'MISSED'
                              ? '#ef4444'
                              : '#64748b',
                      }}
                    >
                      {apt.status}
                    </span>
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
