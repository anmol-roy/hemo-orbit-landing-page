'use server'

import { randomUUID } from 'node:crypto'
import { and, desc, eq, gt, gte, lte, isNull } from 'drizzle-orm'
import { bloodRequests, donorResponses, emergencyAlerts, memberNotifications, memberPreferences, user } from '@/lib/db/schema'
import { db } from '@/lib/db'

type NotificationTrigger =
  | 'NEW_REQUEST_MATCH'
  | 'DONOR_RESPONSE'
  | 'REQUEST_STATUS_UPDATE'
  | 'EMERGENCY_REQUEST'
  | 'DONATION_CONFIRMATION'
  | 'ACCOUNT_UPDATE'
  | 'SUPPORT_TICKET_UPDATE'

/**
 * Deduplication cache: prevent duplicate notifications within 1 hour
 */
async function checkDuplicate(
  userId: string,
  category: string,
  relatedRequestId: string | null,
): Promise<boolean> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)

  const recent = await db
    .select()
    .from(memberNotifications)
    .where(
      relatedRequestId
        ? and(
            eq(memberNotifications.userId, userId),
            eq(memberNotifications.category, category),
            eq(memberNotifications.relatedRequestId, relatedRequestId),
            gte(memberNotifications.createdAt, oneHourAgo),
          )
        : and(
            eq(memberNotifications.userId, userId),
            eq(memberNotifications.category, category),
            isNull(memberNotifications.relatedRequestId),
            gte(memberNotifications.createdAt, oneHourAgo),
          ),
    )
    .limit(1)

  return recent.length > 0
}

/**
 * Create notification with deduplication
 */
export async function createNotification(input: {
  userId: string
  category: string
  title: string
  message: string
  relatedRequestId?: string
}): Promise<{ success: boolean; skipped?: boolean; notificationId?: string }> {
  const { userId, category, title, message, relatedRequestId } = input

  // Check for duplicate
  const isDuplicate = await checkDuplicate(userId, category, relatedRequestId || null)
  if (isDuplicate) {
    return { success: false, skipped: true }
  }

  const id = randomUUID()
  const now = new Date()

  try {
    await db.insert(memberNotifications).values({
      id,
      userId,
      category,
      title,
      message,
      relatedRequestId: relatedRequestId || null,
      createdAt: now,
    })

    return { success: true, notificationId: id }
  } catch (error) {
    console.error('[notification-engine] Create notification failed:', error)
    return { success: false }
  }
}

/**
 * Trigger notifications when a new blood request is created
 */
export async function triggerRequestCreatedNotification(requestId: string): Promise<void> {
  try {
    const request = await db
      .select()
      .from(bloodRequests)
      .where(eq(bloodRequests.id, requestId))
      .limit(1)

    if (!request.length) return

    const req = request[0]

    // Find matching donors
    const matchingDonors = await db
      .select({ userId: user.id })
      .from(user)
      .where(
        and(
          eq(user.bloodGroup, req.bloodGroup),
          eq(user.role, 'MEMBER'),
          eq(user.onboardingComplete, true),
        ),
      )
      .limit(50)

    // Get donor preferences
    const donorsWithConsent = await db
      .select({ userId: memberPreferences.userId })
      .from(memberPreferences)
      .where(
        and(
          eq(memberPreferences.donorAvailable, true),
          eq(memberPreferences.donationRequestsConsent, true),
        ),
      )

    const consentedIds = new Set(donorsWithConsent.map((d) => d.userId))

    // Notify matching donors who have consented
    const now = new Date()
    const notifications = matchingDonors
      .filter((d) => consentedIds.has(d.userId))
      .map((d) => ({
        id: randomUUID(),
        userId: d.userId,
        category: 'REQUESTS',
        title: 'New blood request available',
        message: `A new ${req.bloodGroup} blood request is available in ${req.city}`,
        relatedRequestId: requestId,
        createdAt: now,
      }))

    if (notifications.length > 0) {
      await db.insert(memberNotifications).values(notifications)
    }

    // If critical or urgent, create emergency alert
    if (['URGENT', 'CRITICAL'].includes(req.urgency)) {
      await createEmergencyAlert(requestId, req.urgency === 'CRITICAL' ? 'CRITICAL' : 'HIGH')
    }
  } catch (error) {
    console.error('[notification-engine] Request created notification failed:', error)
  }
}

/**
 * Trigger notification when a donor responds
 */
export async function triggerDonorResponseNotification(
  requestId: string,
  donorUserId: string,
): Promise<void> {
  try {
    const request = await db
      .select()
      .from(bloodRequests)
      .where(eq(bloodRequests.id, requestId))
      .limit(1)

    if (!request.length) return

    const req = request[0]

    await createNotification({
      userId: req.userId,
      category: 'RESPONSES',
      title: 'Donor responded',
      message: `A donor has responded to your ${req.bloodGroup} request for ${req.hospitalName}`,
      relatedRequestId: requestId,
    })
  } catch (error) {
    console.error('[notification-engine] Donor response notification failed:', error)
  }
}

/**
 * Create emergency alert for urgent/critical requests
 */
export async function createEmergencyAlert(
  requestId: string,
  escalationLevel: 'HIGH' | 'CRITICAL',
): Promise<void> {
  try {
    // Check if alert already exists
    const existing = await db
      .select()
      .from(emergencyAlerts)
      .where(eq(emergencyAlerts.requestId, requestId))
      .limit(1)

    if (existing.length) return

    const id = randomUUID()
    const now = new Date()

    await db.insert(emergencyAlerts).values({
      id,
      requestId,
      status: 'ACTIVE',
      escalationLevel,
      notifiedDonors: 0,
      respondedDonors: 0,
      createdAt: now,
      updatedAt: now,
    })
  } catch (error) {
    console.error('[notification-engine] Create emergency alert failed:', error)
  }
}

/**
 * Get emergency requests sorted by urgency and age
 */
export async function getEmergencyRequests(): Promise<
  Array<{
    id: string
    bloodGroup: string
    units: number
    hospitalName: string
    city: string
    urgency: string
    createdAt: Date
    escalationLevel: string
  }>
> {
  try {
    const requests = await db
      .select({
        id: bloodRequests.id,
        bloodGroup: bloodRequests.bloodGroup,
        units: bloodRequests.units,
        hospitalName: bloodRequests.hospitalName,
        city: bloodRequests.city,
        urgency: bloodRequests.urgency,
        createdAt: bloodRequests.createdAt,
        escalationLevel: emergencyAlerts.escalationLevel,
      })
      .from(bloodRequests)
      .innerJoin(emergencyAlerts, eq(bloodRequests.id, emergencyAlerts.requestId))
      .where(
        and(
          eq(bloodRequests.status, 'PENDING'),
          eq(emergencyAlerts.status, 'ACTIVE'),
        ),
      )
      .orderBy(
        // Sort by escalation level (CRITICAL first), then by age
        desc(emergencyAlerts.escalationLevel),
        desc(bloodRequests.createdAt),
      )
      .limit(50)

    return requests
  } catch (error) {
    console.error('[notification-engine] Get emergency requests failed:', error)
    return []
  }
}

/**
 * Update emergency alert with response counts
 */
export async function updateEmergencyAlertCounts(
  requestId: string,
): Promise<void> {
  try {
    const responses = await db
      .select()
      .from(donorResponses)
      .where(eq(donorResponses.requestId, requestId))

    const accepted = responses.filter((r) => r.status === 'ACCEPTED').length

    await db
      .update(emergencyAlerts)
      .set({
        respondedDonors: responses.length,
        updatedAt: new Date(),
      })
      .where(eq(emergencyAlerts.requestId, requestId))
  } catch (error) {
    console.error('[notification-engine] Update emergency alert counts failed:', error)
  }
}

/**
 * Get donor response rate for dashboard analytics
 */
export async function getDonorResponseStats(): Promise<{
  totalDonors: number
  availableDonors: number
  responseRate: number
}> {
  try {
    const totalDonors = await db
      .select()
      .from(user)
      .where(and(eq(user.role, 'MEMBER'), eq(user.onboardingComplete, true)))

    const availableDonors = await db
      .select()
      .from(memberPreferences)
      .where(
        and(
          eq(memberPreferences.donorAvailable, true),
          eq(memberPreferences.donationRequestsConsent, true),
        ),
      )

    return {
      totalDonors: totalDonors.length,
      availableDonors: availableDonors.length,
      responseRate: totalDonors.length > 0 ? (availableDonors.length / totalDonors.length) * 100 : 0,
    }
  } catch (error) {
    console.error('[notification-engine] Get donor response stats failed:', error)
    return { totalDonors: 0, availableDonors: 0, responseRate: 0 }
  }
}
