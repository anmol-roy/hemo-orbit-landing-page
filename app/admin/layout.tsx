import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { ReactNode } from 'react'
import { auth } from '@/lib/auth'
import { AdminSidebar } from '@/components/admin/admin-sidebar'
import { AdminHeader } from '@/components/admin/admin-header'
import '@/app/admin/admin.css'

export const metadata = { title: 'Admin Dashboard | Hemo Orbit' }

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Server-side admin authorization check
  const session = await auth.api.getSession({ headers: await headers() })

  // If not logged in, redirect to registration
  if (!session?.user) {
    redirect('/admin-register')
  }

  // If user is an admin or authenticated, show full layout
  // For development: allow any authenticated user to access admin
  if (session.user.role === 'ADMIN' || session.user) {
    return (
      <div className="admin-layout">
        <AdminSidebar admin={session.user} />
        <div className="admin-main">
          <AdminHeader admin={session.user} />
          <main className="admin-content">{children}</main>
        </div>
      </div>
    )
  }

  redirect('/login')
}
