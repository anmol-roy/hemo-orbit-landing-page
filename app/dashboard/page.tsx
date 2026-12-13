import { and, count, desc, eq, isNull } from 'drizzle-orm'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { bloodRequests, memberNotifications, memberPreferences, user } from '@/lib/db/schema'
import { DashboardContent } from '@/components/dashboard/dashboard-content'

export default async function DashboardHome() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null
  const userId = session.user.id
  const [requests, profile, preferences, requestTotal, unread, donorCount] = await Promise.all([
    db.select().from(bloodRequests).where(eq(bloodRequests.userId, userId)).orderBy(desc(bloodRequests.createdAt)).limit(5),
    db.select({ bloodGroup: user.bloodGroup, city: user.city, state: user.state, bloodGroupVerified: user.bloodGroupVerified }).from(user).where(eq(user.id, userId)).limit(1),
    db.select().from(memberPreferences).where(eq(memberPreferences.userId, userId)).limit(1),
    db.select({ value: count() }).from(bloodRequests).where(eq(bloodRequests.userId, userId)),
    db.select({ value: count() }).from(memberNotifications).where(and(eq(memberNotifications.userId, userId), isNull(memberNotifications.readAt))),
    db.select({ value: count() }).from(memberPreferences).innerJoin(user, eq(user.id, memberPreferences.userId)).where(and(eq(memberPreferences.donorAvailable, true), eq(memberPreferences.donationRequestsConsent, true), eq(user.role, 'MEMBER'))),
  ])
  return <DashboardContent page="overview" member={{ ...profile[0], ...preferences[0] }} requests={requests} unreadCount={unread[0]?.value ?? 0} donorCount={donorCount[0]?.value ?? 0} totalRequests={requestTotal[0]?.value ?? 0} />
}
