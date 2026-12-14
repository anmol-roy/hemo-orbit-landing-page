'use server'

import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { PlaceholderPage } from '../placeholder'

export default async function AuditLogsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    redirect('/admin-register')
  }

  return <PlaceholderPage title="Audit Logs" description="View system audit logs and admin actions" />
}
