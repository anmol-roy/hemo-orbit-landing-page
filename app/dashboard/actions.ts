'use server'

import { randomUUID } from 'node:crypto'
import { and, desc, eq, ilike } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { bloodRequests, memberNotifications, memberPreferences, supportTickets, user } from '@/lib/db/schema'
import { triggerRequestCreatedNotification } from '@/lib/notification-engine'

async function getMemberId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'MEMBER' || !session.user.onboardingComplete) throw new Error('Your session has expired. Please sign in again.')
  return session.user.id
}

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const urgencies = ['NORMAL', 'URGENT', 'CRITICAL']
const text = (value: unknown, max: number) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max

export async function createBloodRequest(input: unknown) {
  const userId = await getMemberId()
  if (!input || typeof input !== 'object') return { error: 'Review the request details and try again.' }
  const data = input as Record<string, unknown>
  if (!text(data.patientName, 120) || !text(data.hospitalName, 160) || !text(data.hospitalAddress, 240) || !text(data.state, 80) || !text(data.city, 100) || !text(data.pincode, 10) || !text(data.contactPhone, 24)) return { error: 'Complete all required fields with valid details.' }
  if (!bloodGroups.includes(String(data.bloodGroup))) return { error: 'Choose a valid blood group.' }
  if (!urgencies.includes(String(data.urgency))) return { error: 'Choose a valid urgency.' }
  if (!Number.isInteger(data.units) || Number(data.units) < 1 || Number(data.units) > 20) return { error: 'Units must be a whole number between 1 and 20.' }
  if (!/^\+?[0-9 ()-]{7,20}$/.test(String(data.contactPhone))) return { error: 'Enter a valid contact phone number.' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data.requiredDate)) || Number.isNaN(Date.parse(`${data.requiredDate}T00:00:00Z`)) || String(data.requiredDate) < new Date().toISOString().slice(0, 10)) return { error: 'Choose a valid date today or later.' }
  if (data.message !== undefined && data.message !== '' && !text(data.message, 1000)) return { error: 'Keep the additional message under 1,000 characters.' }

  const id = `HO-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`
  const now = new Date()
  try {
    await db.transaction(async (tx) => {
      await tx.insert(bloodRequests).values({
        id, userId, patientName: String(data.patientName).trim(), bloodGroup: String(data.bloodGroup),
        units: Number(data.units), urgency: String(data.urgency), hospitalName: String(data.hospitalName).trim(),
        hospitalAddress: String(data.hospitalAddress).trim(), state: String(data.state).trim(), city: String(data.city).trim(),
        pincode: String(data.pincode).trim(), requiredDate: String(data.requiredDate), contactPhone: String(data.contactPhone).trim(),
        message: typeof data.message === 'string' && data.message.trim() ? data.message.trim() : null,
        status: 'PENDING', createdAt: now, updatedAt: now,
      })
      await tx.insert(memberNotifications).values({
        id: randomUUID(), userId, category: 'REQUESTS', title: 'Request submitted',
        message: `Your request ${id} is now pending.`, relatedRequestId: id, createdAt: now,
      })
    })

    // Trigger donor notifications asynchronously (don't wait for completion)
    triggerRequestCreatedNotification(id).catch((error) => {
      console.error('[dashboard] Trigger notification failed:', error)
    })
  } catch (error) {
    console.error('[dashboard] Unable to create blood request', error)
    return { error: 'We couldn\'t submit your request. Please try again.' }
  }
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/my-requests')
  revalidatePath('/dashboard/notifications')
  return { success: true, requestId: id }
}

export async function setDonorAvailability(available: boolean) {
  const userId = await getMemberId()
  if (typeof available !== 'boolean') return { error: 'Choose a valid availability setting.' }
  const now = new Date()
  try {
    await db.insert(memberPreferences).values({ userId, donorAvailable: available, donationRequestsConsent: available, updatedAt: now })
      .onConflictDoUpdate({ target: memberPreferences.userId, set: { donorAvailable: available, donationRequestsConsent: available, updatedAt: now } })
    revalidatePath('/dashboard')
    revalidatePath('/dashboard/donate')
    return { success: true }
  } catch (error) {
    console.error('[dashboard] Unable to update donor availability', error)
    return { error: 'Availability could not be updated. Please try again.' }
  }
}

export async function searchAvailableDonors(filters: { bloodGroup?: string; city?: string; state?: string; country?: string; pincode?: string }) {
  await getMemberId()
  if (!filters || typeof filters !== 'object') return { error: 'Enter valid search filters.' }
  if ([filters.city, filters.state, filters.country, filters.pincode].some((value) => value !== undefined && (typeof value !== 'string' || value.length > 120))) return { error: 'Search filters are too long.' }
  if (filters.bloodGroup && !bloodGroups.includes(filters.bloodGroup)) return { error: 'Choose a valid blood group.' }
  const conditions = [eq(memberPreferences.donorAvailable, true), eq(memberPreferences.donationRequestsConsent, true)]
  if (filters.bloodGroup) conditions.push(eq(user.bloodGroup, filters.bloodGroup))
  if (filters.city?.trim()) conditions.push(ilike(user.city, `%${filters.city.trim().slice(0, 80)}%`))
  if (filters.state?.trim()) conditions.push(ilike(user.state, `%${filters.state.trim().slice(0, 80)}%`))
  if (filters.country?.trim()) conditions.push(ilike(user.country, `%${filters.country.trim().slice(0, 80)}%`))
  if (filters.pincode?.trim()) conditions.push(ilike(user.pincode, `%${filters.pincode.trim().slice(0, 10)}%`))
  try {
    const donors = await db.select({ name: user.name, bloodGroup: user.bloodGroup, city: user.city, state: user.state, verified: user.bloodGroupVerified, lastDonationDate: memberPreferences.lastDonationDate })
      .from(user).innerJoin(memberPreferences, eq(user.id, memberPreferences.userId))
      .where(and(eq(user.role, 'MEMBER'), eq(user.onboardingComplete, true), ...conditions))
      .orderBy(desc(memberPreferences.updatedAt)).limit(30)
    return { donors: donors.map((donor) => ({ ...donor, name: donor.name.split(' ')[0] + ' ' + (donor.name.split(' ')[1]?.[0] ?? '') + '.' })) }
  } catch (error) {
    console.error('[dashboard] Donor search failed', error)
    return { error: 'Donor search is temporarily unavailable. Please try again.' }
  }
}

export async function cancelMemberRequest(id: string) {
  const userId = await getMemberId()
  if (typeof id !== 'string' || id.length > 80) return { error: 'Invalid request.' }
  try {
    const updated = await db.update(bloodRequests).set({ status: 'CANCELLED', updatedAt: new Date() })
      .where(and(eq(bloodRequests.id, id), eq(bloodRequests.userId, userId), eq(bloodRequests.status, 'PENDING')))
      .returning({ id: bloodRequests.id })
    if (!updated.length) return { error: 'Only pending requests can be cancelled.' }
    revalidatePath('/dashboard')
    revalidatePath('/dashboard/my-requests')
    return { success: true }
  } catch (error) {
    console.error('[dashboard] Unable to cancel request', error)
    return { error: 'The request could not be cancelled. Please try again.' }
  }
}

export async function updateMemberProfile(input: unknown) {
  const userId = await getMemberId()
  if (!input || typeof input !== 'object') return { error: 'Review your profile details.' }
  const data = input as Record<string, unknown>
  const participation = data.participationType
  if (!text(data.name, 120) || String(data.name).trim().length < 2) return { error: 'Enter a name between 2 and 120 characters.' }
  if (!text(data.city, 100) || !text(data.state, 80) || !text(data.country, 80) || !text(data.locality, 120) || !/^[A-Za-z0-9 -]{4,10}$/.test(String(data.pincode ?? ''))) return { error: 'Complete the required location fields.' }
  if (data.bloodGroup && !bloodGroups.includes(String(data.bloodGroup))) return { error: 'Choose a valid blood group.' }
  if (!['DONATE', 'REQUEST', 'BOTH'].includes(String(participation))) return { error: 'Choose a participation preference.' }
  try {
    await db.update(user).set({ name: String(data.name).trim(), city: String(data.city).trim(), state: String(data.state).trim(), country: String(data.country).trim(), locality: String(data.locality).trim(), pincode: String(data.pincode).trim(), bloodGroup: data.bloodGroup ? String(data.bloodGroup) : null, participationType: String(participation), capabilities: String(participation), updatedAt: new Date() }).where(eq(user.id, userId))
    revalidatePath('/dashboard')
    revalidatePath('/dashboard/profile')
    return { success: true }
  } catch (error) {
    console.error('[dashboard] Unable to update profile', error)
    return { error: 'Your profile could not be updated. Please try again.' }
  }
}

export async function markAllNotificationsRead() {
  const userId = await getMemberId()
  try {
    await db.update(memberNotifications).set({ readAt: new Date() }).where(and(eq(memberNotifications.userId, userId)))
    revalidatePath('/dashboard/notifications')
    return { success: true }
  } catch {
    return { error: 'Notifications could not be updated.' }
  }
}

export async function deleteMemberNotification(id: string) {
  const userId = await getMemberId()
  if (typeof id !== 'string' || id.length > 80) return { error: 'Invalid notification.' }
  try {
    await db.delete(memberNotifications).where(and(eq(memberNotifications.id, id), eq(memberNotifications.userId, userId)))
    revalidatePath('/dashboard/notifications')
    return { success: true }
  } catch {
    return { error: 'Notification could not be deleted.' }
  }
}

export async function markNotificationRead(id: string) {
  const userId = await getMemberId()
  if (typeof id !== 'string' || id.length > 80) return { error: 'Invalid notification.' }
  try {
    await db.update(memberNotifications).set({ readAt: new Date() }).where(and(eq(memberNotifications.id, id), eq(memberNotifications.userId, userId)))
    revalidatePath('/dashboard/notifications')
    return { success: true }
  } catch {
    return { error: 'Notification could not be updated.' }
  }
}

export async function submitSupportTicket(input: unknown) {
  const userId = await getMemberId()
  if (!input || typeof input !== 'object') return { error: 'Review your support request.' }
  const data = input as Record<string, unknown>
  const email = typeof data.email === 'string' ? data.email.trim() : ''
  const topic = typeof data.topic === 'string' ? data.topic : ''
  const message = typeof data.message === 'string' ? data.message.trim() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { error: 'Enter a valid email address.' }
  if (!['account', 'request', 'privacy', 'feedback'].includes(topic)) return { error: 'Choose a valid support topic.' }
  if (message.length < 10 || message.length > 2000) return { error: 'Your message must be between 10 and 2,000 characters.' }
  try {
    await db.insert(supportTickets).values({ id: randomUUID(), userId, email, topic, message, status: 'OPEN' })
    revalidatePath('/dashboard/support')
    return { success: true }
  } catch (error) {
    console.error('[dashboard] Unable to save support ticket', error)
    return { error: 'Your message was not sent. Please try again.' }
  }
}

export async function getMemberRequests() {
  const userId = await getMemberId()
  return db.select().from(bloodRequests).where(eq(bloodRequests.userId, userId)).orderBy(desc(bloodRequests.createdAt)).limit(100)
}

export async function getMemberNotifications() {
  const userId = await getMemberId()
  return db.select().from(memberNotifications).where(eq(memberNotifications.userId, userId)).orderBy(desc(memberNotifications.createdAt)).limit(100)
}
