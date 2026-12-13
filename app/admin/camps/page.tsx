'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { donationCamps, campRegistrations, user, hospitalRecords } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { desc } from 'drizzle-orm'

export default async function CampsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/login')
  }
  if (!session.user.onboardingComplete) {
    redirect('/onboarding')
  }

  const camps = await db
    .select()
    .from(donationCamps)
    .orderBy(desc(donationCamps.startDate))

  const registrations = await db.select().from(campRegistrations)
  const hospitals = await db.select().from(hospitalRecords)
  const allUsers = await db.select().from(user)

  const userMap = new Map(allUsers.map(u => [u.id, u]))
  const hospitalMap = new Map(hospitals.map(h => [h.id, h.name]))

  const campStats = camps.map(camp => {
    const campRegs = registrations.filter(r => r.campId === camp.id)
    const attended = campRegs.filter(r => r.status === 'ATTENDED').length
    const occupancyRate =
      camp.registrationCapacity > 0 ? Math.round((campRegs.length / camp.registrationCapacity) * 100) : 0

    return {
      ...camp,
      registered: campRegs.length,
      attended,
      occupancyRate,
      hospitalName: camp.hospitalId ? hospitalMap.get(camp.hospitalId) : 'Not assigned',
    }
  })

  const stats = {
    totalCamps: camps.length,
    activeCamps: campStats.filter(c => c.status === 'PUBLISHED').length,
    totalRegistrations: registrations.length,
    totalAttended: registrations.filter(r => r.status === 'ATTENDED').length,
  }

  const statusStats = {
    draft: camps.filter(c => c.status === 'DRAFT').length,
    published: camps.filter(c => c.status === 'PUBLISHED').length,
    cancelled: camps.filter(c => c.status === 'CANCELLED').length,
    completed: camps.filter(c => c.status === 'COMPLETED').length,
  }

  const cityStats: Record<string, number> = {}
  camps.forEach(c => {
    cityStats[c.city] = (cityStats[c.city] || 0) + 1
  })

  return (
    <div className="admin-camps-page">
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Donation Camps</h1>
          <p>Manage blood donation camps and events</p>
        </div>
        <div className="admin-page-actions">
          <button className="admin-btn admin-btn-secondary">Create Camp</button>
          <button className="admin-btn admin-btn-secondary">View Calendar</button>
        </div>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Camps</div>
          <div className="admin-stat-value">{stats.totalCamps}</div>
          <div className="admin-stat-subtext">All time</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Active Camps</div>
          <div className="admin-stat-value" style={{ color: '#4ade80' }}>
            {stats.activeCamps}
          </div>
          <div className="admin-stat-subtext">Currently open</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Registrations</div>
          <div className="admin-stat-value" style={{ color: '#06b6d4' }}>
            {stats.totalRegistrations}
          </div>
          <div className="admin-stat-subtext">Members registered</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Attendance</div>
          <div className="admin-stat-value" style={{ color: '#a855f7' }}>
            {stats.totalAttended}
          </div>
          <div className="admin-stat-subtext">Members attended</div>
        </div>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Camp Status</h2>
        </div>
        <div className="admin-status-grid">
          <div className="admin-status-card">
            <div className="admin-status-label">Draft</div>
            <div className="admin-status-value">{statusStats.draft}</div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Published</div>
            <div className="admin-status-value" style={{ color: '#4ade80' }}>
              {statusStats.published}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Completed</div>
            <div className="admin-status-value" style={{ color: '#06b6d4' }}>
              {statusStats.completed}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Cancelled</div>
            <div className="admin-status-value">{statusStats.cancelled}</div>
          </div>
        </div>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>All Camps</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Camp Name</th>
              <th>Venue</th>
              <th>City</th>
              <th>Dates</th>
              <th>Capacity</th>
              <th>Registered</th>
              <th>Attended</th>
              <th>Occupancy</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {campStats.slice(0, 40).map(camp => {
              const startDate = new Date(camp.startDate).toLocaleDateString()
              const endDate = new Date(camp.endDate).toLocaleDateString()

              return (
                <tr key={camp.id} className="admin-table-row">
                  <td className="admin-table-cell font-semibold">{camp.name}</td>
                  <td className="admin-table-cell text-sm">{camp.venue}</td>
                  <td className="admin-table-cell">{camp.city}</td>
                  <td className="admin-table-cell text-sm">
                    {startDate} to {endDate}
                  </td>
                  <td className="admin-table-cell">{camp.registrationCapacity}</td>
                  <td className="admin-table-cell">
                    <span className="admin-badge-info">{camp.registered}</span>
                  </td>
                  <td className="admin-table-cell">
                    <span className="admin-badge-success">{camp.attended}</span>
                  </td>
                  <td className="admin-table-cell">
                    <span
                      className="admin-badge"
                      style={{
                        backgroundColor:
                          camp.occupancyRate > 80
                            ? '#4ade8020'
                            : camp.occupancyRate > 50
                              ? '#f9731620'
                              : '#94a3b820',
                        color:
                          camp.occupancyRate > 80
                            ? '#4ade80'
                            : camp.occupancyRate > 50
                              ? '#f97316'
                              : '#64748b',
                      }}
                    >
                      {camp.occupancyRate}%
                    </span>
                  </td>
                  <td className="admin-table-cell">
                    <span
                      className="admin-badge"
                      style={{
                        backgroundColor:
                          camp.status === 'PUBLISHED'
                            ? '#4ade8020'
                            : camp.status === 'COMPLETED'
                              ? '#06b6d420'
                              : '#94a3b820',
                        color:
                          camp.status === 'PUBLISHED'
                            ? '#4ade80'
                            : camp.status === 'COMPLETED'
                              ? '#06b6d4'
                              : '#64748b',
                      }}
                    >
                      {camp.status}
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
          <h2>Top Performing Camps</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Rank</th>
              <th>Camp Name</th>
              <th>Registrations</th>
              <th>Attendance Rate</th>
              <th>Occupancy</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {campStats
              .filter(c => c.registered > 0)
              .sort((a, b) => b.registered - a.registered)
              .slice(0, 10)
              .map((camp, idx) => {
                const attendanceRate = camp.registered > 0 ? Math.round((camp.attended / camp.registered) * 100) : 0

                return (
                  <tr key={camp.id} className="admin-table-row">
                    <td className="admin-table-cell font-bold" style={{ color: '#a855f7' }}>
                      #{idx + 1}
                    </td>
                    <td className="admin-table-cell font-semibold">{camp.name}</td>
                    <td className="admin-table-cell">
                      <span className="admin-badge-info">{camp.registered}</span>
                    </td>
                    <td className="admin-table-cell">
                      <span
                        className="admin-badge"
                        style={{
                          backgroundColor: attendanceRate > 70 ? '#4ade8020' : '#f9731620',
                          color: attendanceRate > 70 ? '#4ade80' : '#f97316',
                        }}
                      >
                        {attendanceRate}%
                      </span>
                    </td>
                    <td className="admin-table-cell">
                      <span
                        className="admin-badge"
                        style={{
                          backgroundColor: camp.occupancyRate > 80 ? '#4ade8020' : '#94a3b820',
                          color: camp.occupancyRate > 80 ? '#4ade80' : '#64748b',
                        }}
                      >
                        {camp.occupancyRate}%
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
