'use client'

import { useRouter, usePathname } from 'next/navigation'
import { Bell, Search, LogOut } from 'lucide-react'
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
  const [notificationCount] = useState(3)

  const pageTitle = BREADCRUMB_NAMES[pathname] || 'Dashboard'
  const isHome = pathname === '/admin'

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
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
          <Search size={16} />
          <input
            type="text"
            placeholder="Search members, requests..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search"
          />
        </form>

        {/* Notifications */}
        <button
          className="admin-header-notification"
          aria-label="Notifications"
          type="button"
        >
          <Bell size={20} />
          {notificationCount > 0 && (
            <span className="admin-header-notification-badge">{notificationCount}</span>
          )}
        </button>

        {/* Profile */}
        <div className="admin-header-profile">
          <div className="admin-header-profile-avatar">{adminInitials}</div>
          <span>{admin.name.split(' ')[0]}</span>
        </div>
      </div>
    </header>
  )
}
