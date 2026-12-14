import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { bloodRequests, donorResponses, memberNotifications, user } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user || session.user.role !== 'ADMIN') {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const resolvedParams = await params
    const requestId = resolvedParams.id
    const body = await request.json()
    const { action, donorUserId } = body

    // Validate action
    if (!['fulfill', 'verify'].includes(action)) {
      return new Response(JSON.stringify({ error: 'Invalid action' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Fetch request
    const bloodRequest = await db
      .select()
      .from(bloodRequests)
      .where(eq(bloodRequests.id, requestId))
      .limit(1)

    if (bloodRequest.length === 0) {
      return new Response(JSON.stringify({ error: 'Request not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const now = new Date()

    if (action === 'verify' && donorUserId) {
      // Verify that a specific donor's response is accepted
      const donorResponse = await db
        .select()
        .from(donorResponses)
        .where(
          and(
            eq(donorResponses.requestId, requestId),
            eq(donorResponses.donorUserId, donorUserId)
          )
        )
        .limit(1)

      if (donorResponse.length === 0) {
        return new Response(
          JSON.stringify({ error: 'Donor response not found' }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        )
      }

      // Update donor response to ACCEPTED (verified by admin)
      await db
        .update(donorResponses)
        .set({
          status: 'ACCEPTED',
          updatedAt: now,
        })
        .where(eq(donorResponses.id, donorResponse[0].id))

      // Get donor info
      const donor = await db
        .select()
        .from(user)
        .where(eq(user.id, donorUserId))
        .limit(1)

      // Notify donor that their response was verified
      await db.insert(memberNotifications).values({
        id: randomUUID(),
        userId: donorUserId,
        category: 'DONATIONS',
        title: 'Response Verified by Admin',
        message: `Your response to blood request ${requestId} has been verified. Please proceed with coordination with the hospital.`,
        relatedRequestId: requestId,
        createdAt: now,
      })

      // Notify requester
      await db.insert(memberNotifications).values({
        id: randomUUID(),
        userId: bloodRequest[0].userId,
        category: 'REQUESTS',
        title: 'Donor Response Verified',
        message: `Admin has verified ${donor[0]?.name || 'a donor'}'s response to your request. Please contact them to coordinate.`,
        relatedRequestId: requestId,
        createdAt: now,
      })

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Donor response verified successfully',
          request: {
            id: bloodRequest[0].id,
            status: bloodRequest[0].status,
            bloodGroup: bloodRequest[0].bloodGroup,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }

    if (action === 'fulfill') {
      // Mark request as FULFILLED (after donation confirmed)
      if (bloodRequest[0].status === 'FULFILLED') {
        return new Response(
          JSON.stringify({ error: 'Request already fulfilled' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        )
      }

      await db
        .update(bloodRequests)
        .set({
          status: 'FULFILLED',
          updatedAt: now,
        })
        .where(eq(bloodRequests.id, requestId))

      // Notify all donors who responded
      const allResponses = await db
        .select()
        .from(donorResponses)
        .where(eq(donorResponses.requestId, requestId))

      for (const resp of allResponses) {
        await db.insert(memberNotifications).values({
          id: randomUUID(),
          userId: resp.donorUserId,
          category: 'REQUESTS',
          title: 'Request Fulfilled',
          message: `The blood request ${requestId} has been fulfilled. Thank you for your response!`,
          relatedRequestId: requestId,
          createdAt: now,
        })
      }

      // Notify requester
      await db.insert(memberNotifications).values({
        id: randomUUID(),
        userId: bloodRequest[0].userId,
        category: 'REQUESTS',
        title: 'Request Fulfilled',
        message: `Your blood request ${requestId} has been marked as fulfilled by admin.`,
        relatedRequestId: requestId,
        createdAt: now,
      })

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Request marked as fulfilled',
          request: {
            id: bloodRequest[0].id,
            status: 'FULFILLED',
            bloodGroup: bloodRequest[0].bloodGroup,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Error verifying request:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
