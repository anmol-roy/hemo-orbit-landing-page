import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { AdminRegisterForm } from '@/components/auth/admin-register-form'

export const metadata = { title: 'Admin Registration | Hemo Orbit' }

export default async function AdminRegisterPage() {
  // If already logged in as admin, redirect to dashboard
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user?.role === 'ADMIN') {
    redirect('/admin')
  }

  // If logged in as regular member, redirect to dashboard
  if (session?.user?.role === 'MEMBER') {
    redirect('/dashboard')
  }

  return <AdminRegisterForm />
}
