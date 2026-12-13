import { randomUUID } from 'node:crypto'
import { and, desc, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import {
  bloodRequests,
  donorResponses,
  memberNotifications,
  memberPreferences,
  user,
} from '@/lib/db/schema'

// GET /api/responses - Get all responses for a user's requests
export async function GET(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const requestId = req.nextUrl.searchParams.get('requestId')

    if (requestId) {
      // Get responses for a specific request
      const request = await db
        .select()
        .from(bloodRequests)
        .where(eq(bloodRequests.id, requestId))
        .limit(1)

      if (!request.length || request[0].userId !== session.user.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
      }

      const responses = await db
        .select({
          id: donorResponses.id,
          status: donorResponses.status,
          message: donorResponses.responseMessage,
          createdAt: donorResponses.createdAt,
          donorName: user.name,
          donorCity: user.city,
          donorBloodGroup: user.bloodGroup,
        })
        .from(donorResponses)
        .innerJoin(user, eq(donorResponses.donorUserId, user.id))
        .where(eq(donorResponses.requestId, requestId))
        .orderBy(desc(donorResponses.createdAt))

      return NextResponse.json({ responses, count: responses.length })
    } else {
      // Get incoming requests for this donor
      const userPreferences = await db
        .select()
        .from(memberPreferences)
        .where(eq(memberPreferences.userId, session.user.id))
        .limit(1)

      if (!userPreferences.length || !userPreferences[0].donationRequestsConsent) {
        return NextResponse.json({ responses: [], count: 0 })
      }

      // Get user's blood group
      const userRecord = await db.select().from(user).where(eq(user.id, session.user.id)).limit(1)
      const userBloodGroup = userRecord.length ? userRecord[0].bloodGroup : null

      const incomingRequests = await db
        .select({
          id: bloodRequests.id,
          bloodGroup: bloodRequests.bloodGroup,
          units: bloodRequests.units,
          hospitalName: bloodRequests.hospitalName,
          city: bloodRequests.city,
          urgency: bloodRequests.urgency,
          createdAt: bloodRequests.createdAt,
          userId: bloodRequests.userId,
        })
        .from(bloodRequests)
        .where(and(eq(bloodRequests.bloodGroup, userBloodGroup || ''), eq(bloodRequests.status, 'PENDING')))
        .orderBy(desc(bloodRequests.createdAt))
        .limit(50)

      return NextResponse.json({ incomingRequests, count: incomingRequests.length })
    }
  } catch (error) {
    console.error('[api/responses] Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/responses - Create a donor response to a request
export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const { requestId, responseMessage } = body

    if (!requestId || typeof requestId !== 'string') {
      return NextResponse.json({ error: 'Invalid request ID' }, { status: 400 })
    }

    // Validate request exists and is pending
    const request = await db.select().from(bloodRequests).where(eq(bloodRequests.id, requestId)).limit(1)

    if (!request.length || request[0].status !== 'PENDING') {
      return NextResponse.json({ error: 'Request not found or not pending' }, { status: 404 })
    }

    // Get user's blood group
    const userRecord = await db.select().from(user).where(eq(user.id, session.user.id)).limit(1)
    const userBloodGroup = userRecord.length ? userRecord[0].bloodGroup : null

    // Check blood group match
    if (request[0].bloodGroup !== userBloodGroup) {
      return NextResponse.json({ error: 'Blood group does not match' }, { status: 400 })
    }

    // Check for existing response from this donor
    const existing = await db
      .select()
      .from(donorResponses)
      .where(and(eq(donorResponses.requestId, requestId), eq(donorResponses.donorUserId, session.user.id)))
      .limit(1)

    if (existing.length) {
      return NextResponse.json({ error: 'You have already responded to this request' }, { status: 409 })
    }

    const responseId = randomUUID()
    const now = new Date()

    await db.transaction(async (tx) => {
      // Create response
      await tx.insert(donorResponses).values({
        id: responseId,
        requestId,
        donorUserId: session.user.id,
        status: 'PENDING',
        responseMessage: responseMessage?.trim() || null,
        createdAt: now,
        updatedAt: now,
      })

      // Notify recipient
      const recipient = request[0]
      await tx.insert(memberNotifications).values({
        id: randomUUID(),
        userId: recipient.userId,
        category: 'RESPONSES',
        title: 'Donor responded',
        message: `A donor has responded to your ${recipient.bloodGroup} request`,
        relatedRequestId: requestId,
        createdAt: now,
      })
    })

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/my-requests')

    return NextResponse.json({ success: true, responseId }, { status: 201 })
  } catch (error) {
    console.error('[api/responses POST] Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
