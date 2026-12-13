'use server'

import { randomUUID } from 'node:crypto'
import { eq, and, desc } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { donorResponses, bloodRequests, memberNotifications, user, memberPreferences } from '@/lib/db/schema'

async function getMemberId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'MEMBER' || !session.user.onboardingComplete) {
    throw new Error('Your session has expired. Please sign in again.')
  }
  return session.user.id
}

const isString = (value: unknown): value is string => typeof value === 'string'

/**
 * Get incoming blood requests for a donor
 * Shows only requests matching donor's blood group and preferences
 */
export async function getIncomingRequests(filters?: { bloodGroup?: string; status?: string }) {
  const userId = await getMemberId()

  try {
    // Check if user is a donor
    const preferences = await db.select().from(memberPreferences)
      .where(eq(memberPreferences.userId, userId))
      .limit(1)
    
    if (!preferences.length || !preferences[0].donorAvailable) {
      return { requests: [], message: 'You must set yourself as available to view incoming requests.' }
    }

    // Get user's blood group
    const userRecord = await db.select().from(user).where(eq(user.id, userId)).limit(1)
    if (!userRecord.length || !userRecord[0].bloodGroup) {
      return { requests: [], message: 'Your blood group must be verified to view incoming requests.' }
    }

    const userBloodGroup = userRecord[0].bloodGroup

    // Build query conditions
    const conditions = [
      eq(bloodRequests.bloodGroup, userBloodGroup),
      eq(bloodRequests.status, 'PENDING'),
    ]

    if (filters?.status && ['PENDING', 'FULFILLED'].includes(filters.status)) {
      conditions[1] = eq(bloodRequests.status, filters.status as any)
    }

    // Get requests
    const requests = await db.select({
      id: bloodRequests.id,
      patientName: bloodRequests.patientName,
      bloodGroup: bloodRequests.bloodGroup,
      units: bloodRequests.units,
      urgency: bloodRequests.urgency,
      hospitalName: bloodRequests.hospitalName,
      hospitalAddress: bloodRequests.hospitalAddress,
      state: bloodRequests.state,
      city: bloodRequests.city,
      requiredDate: bloodRequests.requiredDate,
      message: bloodRequests.message,
      status: bloodRequests.status,
      createdAt: bloodRequests.createdAt,
    }).from(bloodRequests)
      .where(and(...conditions))
      .orderBy(desc(bloodRequests.urgency), desc(bloodRequests.createdAt))
      .limit(50)

    return { requests }
  } catch (error) {
    console.error('[donor-response] Failed to get incoming requests', error)
    return { error: 'Could not retrieve incoming requests.', requests: [] }
  }
}

/**
 * Submit a donor response (accept or decline)
 */
export async function submitDonorResponse(input: unknown) {
  const donorUserId = await getMemberId()

  if (!input || typeof input !== 'object') {
    return { error: 'Invalid response submission.' }
  }

  const data = input as Record<string, unknown>
  const requestId = isString(data.requestId) ? data.requestId.trim() : ''
  const responseStatus = isString(data.status) ? data.status : ''
  const message = isString(data.message) ? data.message.trim() : ''

  // Validate inputs
  if (!requestId || requestId.length > 80) {
    return { error: 'Invalid request ID.' }
  }
  if (!['ACCEPTED', 'DECLINED'].includes(responseStatus)) {
    return { error: 'Invalid response status.' }
  }
  if (message && message.length > 500) {
    return { error: 'Response message must be under 500 characters.' }
  }

  try {
    // Verify request exists and is still pending
    const request = await db.select().from(bloodRequests)
      .where(eq(bloodRequests.id, requestId))
      .limit(1)
    
    if (!request.length) {
      return { error: 'Blood request not found.' }
    }
    if (request[0].status !== 'PENDING') {
      return { error: 'This request is no longer accepting responses.' }
    }

    // Check for duplicate response
    const existingResponse = await db.select().from(donorResponses)
      .where(and(
        eq(donorResponses.requestId, requestId),
        eq(donorResponses.donorUserId, donorUserId)
      ))
      .limit(1)
    
    if (existingResponse.length > 0) {
      return { error: 'You have already responded to this request.' }
    }

    // Check donor has matching blood group
    const donor = await db.select().from(user).where(eq(user.id, donorUserId)).limit(1)
    if (!donor.length || donor[0].bloodGroup !== request[0].bloodGroup) {
      return { error: 'Your blood group does not match this request.' }
    }

    const now = new Date()

    // Create response and notification
    await db.transaction(async (tx) => {
      // Create donor response
      await tx.insert(donorResponses).values({
        id: randomUUID(),
        requestId,
        donorUserId,
        status: responseStatus,
        responseMessage: message || null,
        createdAt: now,
        updatedAt: now,
      })

      // Notify requester of response
      await tx.insert(memberNotifications).values({
        id: randomUUID(),
        userId: request[0].userId,
        category: 'REQUESTS',
        title: `Donor ${responseStatus === 'ACCEPTED' ? 'accepted' : 'declined'} request`,
        message: `A donor has ${responseStatus === 'ACCEPTED' ? 'accepted' : 'declined'} your blood request ${requestId}.`,
        relatedRequestId: requestId,
        createdAt: now,
      })

      // If accepted, optionally notify donor of next steps
      if (responseStatus === 'ACCEPTED') {
        await tx.insert(memberNotifications).values({
          id: randomUUID(),
          userId: donorUserId,
          category: 'DONATIONS',
          title: 'Response submitted',
          message: `Your response to request ${requestId} has been submitted. Next steps will be coordinated with the requester.`,
          relatedRequestId: requestId,
          createdAt: now,
        })
      }
    })

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/find-blood')
    revalidatePath('/dashboard/notifications')

    return { success: true, message: `Response ${responseStatus === 'ACCEPTED' ? 'accepted' : 'declined'}.` }
  } catch (error) {
    console.error('[donor-response] Failed to submit response', error)
    return { error: 'Your response could not be submitted. Please try again.' }
  }
}

/**
 * Get donor responses for a specific blood request (for recipient)
 */
export async function getRequestResponses(requestId: string) {
  const userId = await getMemberId()

  if (!isString(requestId) || requestId.length > 80) {
    return { error: 'Invalid request ID.' }
  }

  try {
    // Verify request belongs to current user
    const request = await db.select().from(bloodRequests)
      .where(eq(bloodRequests.id, requestId))
      .limit(1)
    
    if (!request.length) {
      return { error: 'Blood request not found.' }
    }
    if (request[0].userId !== userId) {
      return { error: 'Unauthorized access to this request.' }
    }

    // Get all responses with donor info (privacy-masked)
    const responses = await db.select({
      id: donorResponses.id,
      status: donorResponses.status,
      message: donorResponses.responseMessage,
      createdAt: donorResponses.createdAt,
      donorName: user.name,
      donorCity: user.city,
      donorState: user.state,
    }).from(donorResponses)
      .innerJoin(user, eq(donorResponses.donorUserId, user.id))
      .where(eq(donorResponses.requestId, requestId))
      .orderBy(desc(donorResponses.createdAt))

    // Mask donor names for privacy
    const maskedResponses = responses.map((r) => ({
      ...r,
      donorName: r.donorName.split(' ')[0] + ' ' + (r.donorName.split(' ')[1]?.[0] ?? '') + '.',
    }))

    return { 
      responses: maskedResponses,
      request: {
        id: request[0].id,
        status: request[0].status,
        bloodGroup: request[0].bloodGroup,
        units: request[0].units,
        urgency: request[0].urgency,
      }
    }
  } catch (error) {
    console.error('[donor-response] Failed to get responses', error)
    return { error: 'Could not retrieve responses.' }
  }
}

/**
 * Get donor's response history
 */
export async function getDonorResponseHistory() {
  const donorUserId = await getMemberId()

  try {
    const responses = await db.select({
      id: donorResponses.id,
      requestId: donorResponses.requestId,
      status: donorResponses.status,
      message: donorResponses.responseMessage,
      createdAt: donorResponses.createdAt,
      bloodGroup: bloodRequests.bloodGroup,
      units: bloodRequests.units,
      urgency: bloodRequests.urgency,
      requiredDate: bloodRequests.requiredDate,
    }).from(donorResponses)
      .innerJoin(bloodRequests, eq(donorResponses.requestId, bloodRequests.id))
      .where(eq(donorResponses.donorUserId, donorUserId))
      .orderBy(desc(donorResponses.createdAt))
      .limit(50)

    return { responses }
  } catch (error) {
    console.error('[donor-response] Failed to get response history', error)
    return { error: 'Could not retrieve response history.' }
  }
}

/**
 * Update request status to FULFILLED
 * Can only be done by the requester when they confirm donation received
 */
export async function markRequestFulfilled(requestId: string) {
  const userId = await getMemberId()

  if (!isString(requestId) || requestId.length > 80) {
    return { error: 'Invalid request ID.' }
  }

  try {
    // Verify request belongs to current user
    const request = await db.select().from(bloodRequests)
      .where(eq(bloodRequests.id, requestId))
      .limit(1)
    
    if (!request.length) {
      return { error: 'Blood request not found.' }
    }
    if (request[0].userId !== userId) {
      return { error: 'Unauthorized: only the requester can fulfill a request.' }
    }
    if (request[0].status !== 'PENDING') {
      return { error: 'Only pending requests can be fulfilled.' }
    }

    const now = new Date()

    // Update request status
    await db.transaction(async (tx) => {
      await tx.update(bloodRequests).set({
        status: 'FULFILLED',
        updatedAt: now,
      }).where(eq(bloodRequests.id, requestId))

      // Notify all donors who responded
      const responses = await tx.select({ donorUserId: donorResponses.donorUserId })
        .from(donorResponses)
        .where(eq(donorResponses.requestId, requestId))

      for (const response of responses) {
        await tx.insert(memberNotifications).values({
          id: randomUUID(),
          userId: response.donorUserId,
          category: 'REQUESTS',
          title: 'Request fulfilled',
          message: `The blood request ${requestId} has been fulfilled.`,
          relatedRequestId: requestId,
          createdAt: now,
        })
      }
    })

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/my-requests')
    revalidatePath('/dashboard/notifications')

    return { success: true, message: 'Request marked as fulfilled.' }
  } catch (error) {
    console.error('[donor-response] Failed to mark request fulfilled', error)
    return { error: 'Request status could not be updated. Please try again.' }
  }
}
