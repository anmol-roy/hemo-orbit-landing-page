import { and, count, eq, isNull } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import './dashboard.css'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { memberNotifications, user } from '@/lib/db/schema'

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/login')
  if (session.user.role === 'ADMIN') redirect('/admin')
  if (!session.user.onboardingComplete) redirect('/onboarding')

  const [profile, unread] = await Promise.all([
    db.select({ name: user.name, email: user.email, image: user.image, bloodGroup: user.bloodGroup, city: user.city, state: user.state, dateOfBirth: user.dateOfBirth, phoneNumber: user.phoneNumber, gender: user.gender, country: user.country, locality: user.locality, pincode: user.pincode, bloodGroupVerified: user.bloodGroupVerified, participationType: user.participationType }).from(user).where(eq(user.id, session.user.id)).limit(1),
    db.select({ value: count() }).from(memberNotifications).where(and(eq(memberNotifications.userId, session.user.id), isNull(memberNotifications.readAt))),
  ])
  const member = profile[0]
  if (!member) redirect('/login')
  const fields = [member.name, member.email, member.phoneNumber, member.city, member.state, member.bloodGroup, member.dateOfBirth]
  const profileCompletion = Math.round((fields.filter(Boolean).length / fields.length) * 100)
  return <DashboardShell member={{ ...member, profileCompletion, unreadCount: unread[0]?.value ?? 0 }}>{children}</DashboardShell>
}
