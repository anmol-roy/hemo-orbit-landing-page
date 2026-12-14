'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  HeartPulse,
  LayoutDashboard,
  Users,
  UserCheck,
  Stethoscope,
  Droplet,
  Building2,
  AlertTriangle,
  Ambulance,
  Calendar,
  Ticket,
  BarChart3,
  FileText,
  Lock,
  Settings,
  Menu,
  X,
} from 'lucide-react'
import { SignOutButton } from '@/components/auth/sign-out-button'

interface AdminSidebarProps {
  admin: { name: string; role: string }
}

const NAV_SECTIONS = [
  {
    label: 'OVERVIEW',
    items: [{ label: 'Dashboard', href: '/admin', icon: LayoutDashboard }],
  },
  {
    label: 'MANAGEMENT',
    items: [
      { label: 'Members', href: '/admin/members', icon: Users },
      { label: 'Donors', href: '/admin/donors', icon: UserCheck },
      { label: 'Recipients', href: '/admin/recipients', icon: Stethoscope },
    ],
  },
  {
    label: 'OPERATIONS',
    items: [
      { label: 'Blood Requests', href: '/admin/requests', icon: Droplet },
      { label: 'Inventory', href: '/admin/inventory', icon: Building2 },
      { label: 'Hospitals', href: '/admin/hospitals', icon: Building2 },
      { label: 'Emergency SOS', href: '/admin/emergency', icon: AlertTriangle },
      { label: 'Donations', href: '/admin/donations', icon: Ambulance },
    ],
  },
  {
    label: 'COMMUNITY',
    items: [
      { label: 'Camps', href: '/admin/camps', icon: Calendar },
      { label: 'Appointments', href: '/admin/appointments', icon: Calendar },
      { label: 'Support Tickets', href: '/admin/support', icon: Ticket },
    ],
  },
  {
    label: 'INSIGHTS',
    items: [
      { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
      { label: 'Reports', href: '/admin/reports', icon: FileText },
    ],
  },
  {
    label: 'SECURITY',
    items: [{ label: 'Audit Logs', href: '/admin/audit-logs', icon: Lock }],
  },
  {
    label: 'SYSTEM',
    items: [{ label: 'Admin Settings', href: '/admin/settings', icon: Settings }],
  },
]

export function AdminSidebar({ admin }: AdminSidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const pathname = usePathname()

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin'
    return pathname.startsWith(href)
  }

  const adminInitials = admin.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        className="admin-mobile-menu-btn"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label="Toggle menu"
      >
        {mobileOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar */}
      <aside className={`admin-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        {/* Header */}
        <div className="admin-sidebar-header">
          <div className="admin-sidebar-logo">
            <HeartPulse size={24} />
            <span>Hemo Orbit</span>
          </div>
        </div>

        {/* Navigation - with independent scrolling */}
        <nav className="admin-sidebar-nav">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <div className="admin-sidebar-label">{section.label}</div>
              {section.items.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`admin-sidebar-item ${isActive(item.href) ? 'active' : ''}`}
                    onClick={() => setMobileOpen(false)}
                  >
                    <Icon size={19} />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="admin-sidebar-footer">
          <div className="admin-sidebar-user">
            <div className="admin-sidebar-avatar">{adminInitials}</div>
            <div className="admin-sidebar-user-info">
              <div className="admin-sidebar-user-name">{admin.name}</div>
              <div className="admin-sidebar-user-role">Administrator</div>
            </div>
          </div>
          <SignOutButton className="admin-sidebar-logout" />
        </div>
      </aside>
    </>
  )
}
