import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { AdminLoginForm } from '@/components/auth/admin-login-form'

export const metadata = { title: 'Admin Login | Hemo Orbit' }

export default async function AdminLoginPage() {
  // If already logged in as admin, redirect to dashboard
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user?.role === 'ADMIN') {
    redirect('/admin')
  }

  // If logged in as regular member, redirect to dashboard
  if (session?.user?.role === 'MEMBER') {
    redirect('/dashboard')
  }

  return <AdminLoginForm />
}
