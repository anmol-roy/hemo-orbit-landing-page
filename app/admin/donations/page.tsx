'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { donationRecords, user, bloodRequests } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { desc } from 'drizzle-orm'

export default async function DonationsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/login')
  }
  if (!session.user.onboardingComplete) {
    redirect('/onboarding')
  }

  const donations = await db
    .select()
    .from(donationRecords)
    .orderBy(desc(donationRecords.donationDate))

  const allUsers = await db.select().from(user)
  const userMap = new Map(allUsers.map(u => [u.id, u]))

  const stats = {
    totalDonations: donations.length,
    pending: donations.filter(d => d.status === 'PENDING').length,
    confirmed: donations.filter(d => d.status === 'CONFIRMED' || d.status === 'ATTENDED').length,
    totalUnits: donations.reduce((sum, d) => sum + d.units, 0),
  }

  const bloodGroupStats = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => ({
    bloodGroup: bg,
    donations: donations.filter(d => d.bloodGroup === bg).length,
    units: donations.filter(d => d.bloodGroup === bg).reduce((sum, d) => sum + d.units, 0),
  }))

  const donationsByStatus = {
    pending: donations.filter(d => d.status === 'PENDING').length,
    confirmed: donations.filter(d => d.status === 'CONFIRMED').length,
    attended: donations.filter(d => d.status === 'ATTENDED').length,
  }

  const monthlyStats = donations.reduce(
    (acc, d) => {
      const month = d.donationDate
      if (!acc[month]) acc[month] = 0
      acc[month]++
      return acc
    },
    {} as Record<string, number>
  )

  return (
    <div className="admin-donations-page">
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Donation Records</h1>
          <p>Track and manage blood donations</p>
        </div>
        <div className="admin-page-actions">
          <button className="admin-btn admin-btn-secondary">Record Donation</button>
          <button className="admin-btn admin-btn-secondary">Export Data</button>
        </div>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Donations</div>
          <div className="admin-stat-value">{stats.totalDonations}</div>
          <div className="admin-stat-subtext">All time</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Pending Confirmation</div>
          <div className="admin-stat-value" style={{ color: '#f97316' }}>
            {stats.pending}
          </div>
          <div className="admin-stat-subtext">Awaiting verification</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Confirmed Donations</div>
          <div className="admin-stat-value" style={{ color: '#4ade80' }}>
            {stats.confirmed}
          </div>
          <div className="admin-stat-subtext">Completed</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Units</div>
          <div className="admin-stat-value" style={{ color: '#06b6d4' }}>
            {stats.totalUnits}
          </div>
          <div className="admin-stat-subtext">Blood units collected</div>
        </div>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Donations by Blood Group</h2>
        </div>
        <div className="admin-blood-group-grid">
          {bloodGroupStats.map(stat => (
            <div key={stat.bloodGroup} className="admin-bg-card-small">
              <div className="admin-bg-title">{stat.bloodGroup}</div>
              <div className="admin-bg-count">{stat.donations}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
                {stat.units} units
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Donation Status</h2>
        </div>
        <div className="admin-status-grid">
          <div className="admin-status-card">
            <div className="admin-status-label">Pending</div>
            <div className="admin-status-value" style={{ color: '#f97316' }}>
              {donationsByStatus.pending}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Confirmed</div>
            <div className="admin-status-value" style={{ color: '#06b6d4' }}>
              {donationsByStatus.confirmed}
            </div>
          </div>
          <div className="admin-status-card">
            <div className="admin-status-label">Attended</div>
            <div className="admin-status-value" style={{ color: '#4ade80' }}>
              {donationsByStatus.attended}
            </div>
          </div>
        </div>
      </div>

      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Recent Donations</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Donor</th>
              <th>Blood Group</th>
              <th>Units</th>
              <th>Donation Date</th>
              <th>Status</th>
              <th>Confirmed By</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {donations.slice(0, 30).map(donation => {
              const donor = donation.donorUserId ? userMap.get(donation.donorUserId) : null
              const confirmer = donation.confirmedBy ? userMap.get(donation.confirmedBy) : null

              return (
                <tr key={donation.id} className="admin-table-row">
                  <td className="admin-table-cell font-semibold">{donor?.name || '—'}</td>
                  <td className="admin-table-cell">
                    <span
                      className="admin-badge"
                      style={{
                        backgroundColor: '#dc263620',
                        color: '#dc2636',
                      }}
                    >
                      {donation.bloodGroup}
                    </span>
                  </td>
                  <td className="admin-table-cell">{donation.units}</td>
                  <td className="admin-table-cell text-sm">{donation.donationDate}</td>
                  <td className="admin-table-cell">
                    <span
                      className="admin-badge"
                      style={{
                        backgroundColor:
                          donation.status === 'ATTENDED'
                            ? '#4ade8020'
                            : donation.status === 'CONFIRMED'
                              ? '#06b6d420'
                              : '#f9731620',
                        color:
                          donation.status === 'ATTENDED'
                            ? '#4ade80'
                            : donation.status === 'CONFIRMED'
                              ? '#06b6d4'
                              : '#f97316',
                      }}
                    >
                      {donation.status}
                    </span>
                  </td>
                  <td className="admin-table-cell text-sm">{confirmer?.name || '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
