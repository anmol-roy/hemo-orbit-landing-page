import { desc, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { bloodRequests, memberNotifications, memberPreferences, user } from '@/lib/db/schema'
import { DashboardContent } from '@/components/dashboard/dashboard-content'

const sections = ['find-blood', 'request-blood', 'my-requests', 'donate', 'incoming-requests', 'donation-history', 'notifications', 'profile', 'settings', 'support'] as const
const titles: Record<(typeof sections)[number], string> = {
  'find-blood': 'Find Blood', 'request-blood': 'Request Blood', 'my-requests': 'My Requests', donate: 'Donate Blood',
  'incoming-requests': 'Incoming Requests', 'donation-history': 'Donation History', notifications: 'Notifications',
  profile: 'My Profile', settings: 'Settings', support: 'Help & Support',
}

export default async function DashboardSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params
  if (!sections.includes(section as (typeof sections)[number])) notFound()
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null
  const userId = session.user.id
  const [member, requests, notifications] = await Promise.all([
    db.select({ name: userTable.name, email: userTable.email, phoneNumber: userTable.phoneNumber, dateOfBirth: userTable.dateOfBirth, gender: userTable.gender, country: userTable.country, state: userTable.state, city: userTable.city, locality: userTable.locality, pincode: userTable.pincode, bloodGroup: userTable.bloodGroup, bloodGroupVerified: userTable.bloodGroupVerified, participationType: userTable.participationType }).from(userTable).where(eq(userTable.id, userId)).limit(1),
    db.select().from(bloodRequests).where(eq(bloodRequests.userId, userId)).orderBy(desc(bloodRequests.createdAt)).limit(100),
    db.select().from(memberNotifications).where(eq(memberNotifications.userId, userId)).orderBy(desc(memberNotifications.createdAt)).limit(100),
  ])
  const preference = await db.select().from(memberPreferences).where(eq(memberPreferences.userId, userId)).limit(1)
  return <DashboardContent page={section as (typeof sections)[number]} title={titles[section as (typeof sections)[number]]} member={{ ...member[0], ...preference[0] }} requests={requests} notifications={notifications} unreadCount={notifications.filter((notice) => !notice.readAt).length} />
}

import { user as userTable } from '@/lib/db/schema'
