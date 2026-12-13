'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user, donationRecords, memberPreferences } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { eq, desc, and, inArray } from 'drizzle-orm'

export default async function DonorsPage() {
  // Server-side auth check
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/login')
  }
  if (!session.user.onboardingComplete) {
    redirect('/onboarding')
  }

  // Fetch all users with DONOR participation type
  const allUsers = await db
    .select()
    .from(user)
    .orderBy(desc(user.createdAt))

  // Filter to donors and get their preferences
  const donorIds = allUsers
    .filter(u => u.participationType === 'DONOR' || u.participationType === 'BOTH')
    .map(u => u.id)

  const donorPreferences = donorIds.length > 0
    ? await db
        .select()
        .from(memberPreferences)
        .where(inArray(memberPreferences.userId, donorIds))
    : []

  const donorRecords = await db
    .select()
    .from(donationRecords)
    .orderBy(desc(donationRecords.donationDate))

  // Build donor list with stats
  const donors = allUsers
    .filter(u => u.participationType === 'DONOR' || u.participationType === 'BOTH')
    .map(donor => {
      const prefs = donorPreferences.find(p => p.userId === donor.id)
      const donations = donorRecords.filter(d => d.donorUserId === donor.id)
      const verifiedCount = donations.filter(d => d.status === 'PENDING' || d.status === 'ATTENDED').length

      return {
        ...donor,
        preferences: prefs,
        totalDonations: donations.length,
        verified: donor.bloodGroupVerified,
        contactMethod: prefs?.donorPreferredContactMethod || 'Not set',
        lastDonation: donor.dateOfBirth ? (prefs?.lastDonationDate || 'Never') : '—',
        available: prefs?.donorAvailable ?? false,
      }
    })

  // Statistics
  const totalDonors = donors.length
  const availableDonors = donors.filter(d => d.available).length
  const verifiedDonors = donors.filter(d => d.verified).length
  const activeDonors = donors.filter(d => d.totalDonations > 0).length

  // Count by blood group
  const donorsByBloodGroup = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => ({
    bloodGroup: bg,
    count: donors.filter(d => d.bloodGroup === bg).length,
  }))

  return (
    <div className="admin-donors-page">
      <div className="admin-page-header">
        <div className="admin-page-title-section">
          <h1>Donor Management</h1>
          <p>Monitor active donors and their contribution history</p>
        </div>
        <div className="admin-page-actions">
          <button className="admin-btn admin-btn-secondary">Export Donors</button>
          <button className="admin-btn admin-btn-secondary">Send Campaign</button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Donors</div>
          <div className="admin-stat-value">{totalDonors}</div>
          <div className="admin-stat-subtext">Registered donors</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Available Now</div>
          <div className="admin-stat-value" style={{ color: '#4ade80' }}>
            {availableDonors}
          </div>
          <div className="admin-stat-subtext">Ready to donate</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Blood Verified</div>
          <div className="admin-stat-value" style={{ color: '#06b6d4' }}>
            {verifiedDonors}
          </div>
          <div className="admin-stat-subtext">Verified blood group</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Active Contributors</div>
          <div className="admin-stat-value" style={{ color: '#a855f7' }}>
            {activeDonors}
          </div>
          <div className="admin-stat-subtext">At least 1 donation</div>
        </div>
      </div>

      {/* Blood Group Distribution */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Donors by Blood Group</h2>
        </div>
        <div className="admin-blood-group-grid">
          {donorsByBloodGroup.map(stat => (
            <div key={stat.bloodGroup} className="admin-bg-card-small">
              <div className="admin-bg-title">{stat.bloodGroup}</div>
              <div className="admin-bg-count">{stat.count}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Donor List */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Donor Directory</h2>
          <input
            type="text"
            placeholder="Search by name or email..."
            className="admin-search-input"
          />
        </div>

        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Blood Group</th>
              <th>Location</th>
              <th>Donations</th>
              <th>Last Donation</th>
              <th>Status</th>
              <th>Verified</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {donors.slice(0, 50).map(donor => (
              <tr key={donor.id} className="admin-table-row">
                <td className="admin-table-cell font-semibold">{donor.name}</td>
                <td className="admin-table-cell text-sm">{donor.email}</td>
                <td className="admin-table-cell">
                  <span
                    className="admin-badge"
                    style={{
                      backgroundColor: '#dc263620',
                      color: '#dc2636',
                    }}
                  >
                    {donor.bloodGroup || 'Unknown'}
                  </span>
                </td>
                <td className="admin-table-cell text-sm">
                  {donor.city}, {donor.state}
                </td>
                <td className="admin-table-cell">
                  <span className="admin-badge-info">{donor.totalDonations}</span>
                </td>
                <td className="admin-table-cell text-sm">{donor.lastDonation}</td>
                <td className="admin-table-cell">
                  <span
                    className="admin-badge"
                    style={{
                      backgroundColor: donor.available ? '#4ade8020' : '#f1f5f920',
                      color: donor.available ? '#4ade80' : '#64748b',
                    }}
                  >
                    {donor.available ? 'Available' : 'Unavailable'}
                  </span>
                </td>
                <td className="admin-table-cell">
                  {donor.verified ? (
                    <span className="admin-badge-success">✓ Verified</span>
                  ) : (
                    <span className="admin-badge-warning">Pending</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {donors.length > 50 && (
          <div className="admin-pagination">
            <p>Showing 50 of {donors.length} donors</p>
          </div>
        )}
      </div>

      {/* Top Contributors */}
      <div className="admin-content-section">
        <div className="admin-section-header">
          <h2>Top Contributors</h2>
        </div>
        <table className="admin-table">
          <thead className="admin-table-head">
            <tr>
              <th>Rank</th>
              <th>Name</th>
              <th>Blood Group</th>
              <th>Total Donations</th>
              <th>Contact</th>
            </tr>
          </thead>
          <tbody className="admin-table-body">
            {donors
              .sort((a, b) => b.totalDonations - a.totalDonations)
              .slice(0, 10)
              .map((donor, idx) => (
                <tr key={donor.id} className="admin-table-row">
                  <td className="admin-table-cell font-bold" style={{ color: '#a855f7' }}>
                    #{idx + 1}
                  </td>
                  <td className="admin-table-cell font-semibold">{donor.name}</td>
                  <td className="admin-table-cell">
                    <span
                      className="admin-badge"
                      style={{
                        backgroundColor: '#dc263620',
                        color: '#dc2636',
                      }}
                    >
                      {donor.bloodGroup}
                    </span>
                  </td>
                  <td className="admin-table-cell">
                    <span className="admin-badge-success">{donor.totalDonations}</span>
                  </td>
                  <td className="admin-table-cell text-sm">{donor.email}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
