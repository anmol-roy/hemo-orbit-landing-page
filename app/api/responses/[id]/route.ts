import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { bloodRequests, donorResponses, memberNotifications, user } from '@/lib/db/schema'

// PATCH /api/responses/[id] - Accept or decline a response
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id: responseId } = await params
    const body = await req.json()
    const { action } = body

    if (!['accept', 'decline'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    // Get the response
    const response = await db
      .select()
      .from(donorResponses)
      .where(eq(donorResponses.id, responseId))
      .limit(1)

    if (!response.length) {
      return NextResponse.json({ error: 'Response not found' }, { status: 404 })
    }

    // Verify the user owns the request
    const request = await db
      .select()
      .from(bloodRequests)
      .where(eq(bloodRequests.id, response[0].requestId))
      .limit(1)

    if (!request.length || request[0].userId !== session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const now = new Date()
    const newStatus = action === 'accept' ? 'ACCEPTED' : 'DECLINED'

    await db.transaction(async (tx) => {
      // Update response status
      await tx.update(donorResponses).set({ status: newStatus, updatedAt: now }).where(eq(donorResponses.id, responseId))

      // Notify donor
      const donor = await tx
        .select({ id: user.id })
        .from(user)
        .where(eq(user.id, response[0].donorUserId))
        .limit(1)

      if (donor.length) {
        await tx.insert(memberNotifications).values({
          id: randomUUID(),
          userId: donor[0].id,
          category: 'REQUESTS',
          title: `Your response was ${newStatus.toLowerCase()}`,
          message: `The request for ${request[0].bloodGroup} has been ${newStatus.toLowerCase()}`,
          relatedRequestId: response[0].requestId,
          createdAt: now,
        })
      }

      // If accepted, check if we should update request status
      if (action === 'accept') {
        // Keep request PENDING until recipient confirms fulfillment
        // This prevents auto-marking as fulfilled
      }
    })

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/my-requests')

    return NextResponse.json({ success: true, newStatus })
  } catch (error) {
    console.error('[api/responses/[id]] Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
