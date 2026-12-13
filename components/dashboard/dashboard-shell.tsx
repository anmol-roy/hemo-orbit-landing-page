'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Toaster } from 'sonner'
import { Activity, Bell, ChevronDown, CircleHelp, ClipboardList, Droplet, HeartHandshake, HeartPulse, LayoutDashboard, Menu, Search, Settings, ShieldCheck, UserRound, UsersRound, X, LogOut } from 'lucide-react'
import { SignOutButton } from '@/components/auth/sign-out-button'

const groups = [
  { title: 'Workspace', items: [
    { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Find Blood', href: '/dashboard/find-blood', icon: Search },
    { label: 'Request Blood', href: '/dashboard/request-blood', icon: HeartPulse },
    { label: 'My Requests', href: '/dashboard/my-requests', icon: ClipboardList },
  ] },
  { title: 'Donation', items: [
    { label: 'Donate Blood', href: '/dashboard/donate', icon: Droplet },
    { label: 'Incoming Requests', href: '/dashboard/incoming-requests', icon: HeartHandshake },
    { label: 'Donation History', href: '/dashboard/donation-history', icon: Activity },
    { label: 'Notifications', href: '/dashboard/notifications', icon: Bell },
  ] },
  { title: 'Account', items: [
    { label: 'My Profile', href: '/dashboard/profile', icon: UserRound },
    { label: 'Settings', href: '/dashboard/settings', icon: Settings },
    { label: 'Help & Support', href: '/dashboard/support', icon: CircleHelp },
  ] },
]

type Member = { name: string; email: string; image?: string | null; bloodGroup: string | null; city: string | null; state: string | null; profileCompletion: number; unreadCount: number }

export function DashboardShell({ member, children }: { member: Member; children: React.ReactNode }) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const activeTitle = groups.flatMap((group) => group.items).find((item) => item.href === pathname)?.label ?? 'Overview'
  const initials = member.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()

  return <div className="dashboard-frame"><Toaster position="top-right" richColors />
    {mobileOpen && <button type="button" aria-label="Close navigation" className="dashboard-scrim" onClick={() => setMobileOpen(false)} />}
    <aside className={`dashboard-sidebar ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-open' : ''}`}>
      <div className="dashboard-brand-row">
        <Link href="/dashboard" className="dashboard-brand"><span className="brand-mark"><HeartPulse aria-hidden="true" /></span>{!collapsed && <span>hemo<span className="brand-light">orbit</span></span>}</Link>
        <button type="button" className="sidebar-collapse" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}><ChevronDown /></button>
        <button type="button" className="sidebar-mobile-close" aria-label="Close menu" onClick={() => setMobileOpen(false)}><X /></button>
      </div>
      <div className="sidebar-tagline">{!collapsed && 'Connecting Donors. Saving Lives.'}</div>
      <nav className="dashboard-nav" aria-label="Member dashboard">
        {groups.map((group) => <div className="nav-group" key={group.title}>
          {!collapsed && <div className="nav-group-label">{group.title}</div>}
          {group.items.map(({ label, href, icon: Icon }) => {
            const active = href === '/dashboard' ? pathname === href : pathname.startsWith(href)
            return <Link key={href} href={href} title={collapsed ? label : undefined} aria-current={active ? 'page' : undefined} onClick={() => setMobileOpen(false)} className={`dashboard-nav-link ${active ? 'active' : ''}`}><Icon aria-hidden="true" /><span>{label}</span>{label === 'Notifications' && member.unreadCount > 0 && <b className="nav-unread">{member.unreadCount}</b>}</Link>
          })}
        </div>)}
      </nav>
      <div className="sidebar-bottom">
        <Link href="/dashboard/profile" className="sidebar-profile"><span className="member-avatar">{initials}</span>{!collapsed && <span className="sidebar-member"><strong>{member.name}</strong><small>Member account</small></span>}</Link>
        <div className="sidebar-signout"><LogOut aria-hidden="true" /><SignOutButton /></div>
      </div>
    </aside>
    <div className="dashboard-main-column">
      <header className="dashboard-topbar">
        <button type="button" className="mobile-menu-trigger" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu /></button>
        <div className="topbar-heading"><div className="breadcrumb">Member portal <span>/</span> {activeTitle}</div><h1>{activeTitle}</h1></div>
        <div className="topbar-actions">
          <label className="dashboard-search"><Search aria-hidden="true" /><input aria-label="Search dashboard" placeholder="Search anything" onKeyDown={(event) => { if (event.key === 'Enter') { const value = event.currentTarget.value.toLowerCase(); if (value.includes('request')) window.location.href = '/dashboard/my-requests'; else if (value.includes('donor') || value.includes('blood')) window.location.href = '/dashboard/find-blood' } }} /></label>
          <Link className="topbar-notification" href="/dashboard/notifications" aria-label={`Notifications, ${member.unreadCount} unread`}><Bell />{member.unreadCount > 0 && <i />}</Link>
          <details className="user-menu"><summary className="topbar-user"><span className="member-avatar small">{initials}</span><span>{member.name.split(' ')[0]}</span><ChevronDown /></summary><div className="user-menu-panel"><Link href="/dashboard/profile">View profile</Link><Link href="/dashboard/settings">Account settings</Link><Link href="/dashboard/support">Help &amp; support</Link><div className="user-menu-logout"><LogOut aria-hidden="true" /><SignOutButton /></div></div></details>
        </div>
      </header>
      <main className="dashboard-content">{children}</main>
    </div>
  </div>
}
