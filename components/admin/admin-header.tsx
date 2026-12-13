'use client'

import { useRouter, usePathname } from 'next/navigation'
import { Bell, Search } from 'lucide-react'
import { useState } from 'react'

interface AdminHeaderProps {
  admin: { name: string }
}

const BREADCRUMB_NAMES: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/members': 'Members',
  '/admin/donors': 'Donors',
  '/admin/recipients': 'Recipients',
  '/admin/requests': 'Blood Requests',
  '/admin/inventory': 'Inventory',
  '/admin/hospitals': 'Hospitals',
  '/admin/emergency': 'Emergency SOS',
  '/admin/donations': 'Donations',
  '/admin/camps': 'Donation Camps',
  '/admin/appointments': 'Appointments',
  '/admin/support': 'Support Tickets',
  '/admin/analytics': 'Analytics',
  '/admin/reports': 'Reports',
  '/admin/audit-logs': 'Audit Logs',
  '/admin/settings': 'Settings',
}

export function AdminHeader({ admin }: AdminHeaderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const [notificationCount] = useState(3) // Placeholder

  const pageTitle = BREADCRUMB_NAMES[pathname] || 'Dashboard'
  const isHome = pathname === '/admin'

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      // Global search functionality can be implemented later
      console.log('Search:', searchQuery)
    }
  }

  const adminInitials = admin.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <header className="admin-header">
      <div className="admin-header-left">
        <h1 className="admin-header-title">{pageTitle}</h1>
        {!isHome && (
          <div className="admin-header-breadcrumb">
            <a href="/admin">Dashboard</a>
            <span>/</span>
            <span>{pageTitle}</span>
          </div>
        )}
      </div>

      <div className="admin-header-right">
        {/* Global Search */}
        <form className="admin-header-search" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search members, requests, hospitals..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Search size={16} style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
        </form>

        {/* Notifications */}
        <div className="admin-header-notification">
          <Bell size={20} />
          {notificationCount > 0 && <span className="admin-header-notification-badge">{notificationCount}</span>}
        </div>

        {/* Profile */}
        <div className="admin-header-profile">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div className="admin-header-profile-avatar">{adminInitials}</div>
            <span style={{ fontSize: '0.875rem' }}>{admin.name.split(' ')[0]}</span>
          </div>
        </div>
      </div>
    </header>
  )
}
