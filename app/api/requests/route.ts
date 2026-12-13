import { randomUUID } from 'node:crypto'
import { and, desc, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { bloodRequests, donationRecords, emergencyAlerts, memberNotifications } from '@/lib/db/schema'

// GET /api/requests - Get requests (admin dashboard or user's requests)
export async function GET(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const isAdmin = session.user.role === 'ADMIN'

    if (isAdmin) {
      // Admin: Get all requests with emergency status
      const requests = await db
        .select({
          id: bloodRequests.id,
          bloodGroup: bloodRequests.bloodGroup,
          units: bloodRequests.units,
          urgency: bloodRequests.urgency,
          status: bloodRequests.status,
          hospitalName: bloodRequests.hospitalName,
          city: bloodRequests.city,
          state: bloodRequests.state,
          createdAt: bloodRequests.createdAt,
          userId: bloodRequests.userId,
        })
        .from(bloodRequests)
        .orderBy(desc(bloodRequests.createdAt))
        .limit(100)

      // Get emergency status
      const emergencies = await db.select().from(emergencyAlerts)

      const enriched = requests.map((r) => ({
        ...r,
        emergency: emergencies.find((e) => e.requestId === r.id),
      }))

      return NextResponse.json({ requests: enriched, count: enriched.length })
    } else {
      // Member: Get their own requests
      const requests = await db
        .select()
        .from(bloodRequests)
        .where(eq(bloodRequests.userId, session.user.id))
        .orderBy(desc(bloodRequests.createdAt))
        .limit(100)

      return NextResponse.json({ requests, count: requests.length })
    }
  } catch (error) {
    console.error('[api/requests GET] Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/requests/:id/fulfill - Mark request as fulfilled
export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const url = new URL(req.url)
    const pathParts = url.pathname.split('/')
    const requestId = pathParts[3]
    const action = pathParts[4]

    if (action === 'fulfill') {
      // Mark request as fulfilled
      const body = await req.json()
      const { donationDate, units } = body

      // Verify user owns the request
      const request = await db
        .select()
        .from(bloodRequests)
        .where(eq(bloodRequests.id, requestId))
        .limit(1)

      if (!request.length || request[0].userId !== session.user.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
      }

      const now = new Date()

      await db.transaction(async (tx) => {
        // Update request status
        await tx
          .update(bloodRequests)
          .set({ status: 'FULFILLED', updatedAt: now })
          .where(eq(bloodRequests.id, requestId))

        // Create donation record
        await tx.insert(donationRecords).values({
          id: randomUUID(),
          requestId,
          donorUserId: '', // Will be set by donor
          recipientUserId: request[0].userId,
          units: units || request[0].units,
          bloodGroup: request[0].bloodGroup,
          donationDate,
          status: 'CONFIRMED',
          confirmedBy: session.user.id,
          confirmedAt: now,
          createdAt: now,
          updatedAt: now,
        })

        // Update emergency alert if exists
        const emergency = await tx
          .select()
          .from(emergencyAlerts)
          .where(eq(emergencyAlerts.requestId, requestId))
          .limit(1)

        if (emergency.length) {
          await tx
            .update(emergencyAlerts)
            .set({ status: 'RESOLVED', resolvedAt: now, updatedAt: now })
            .where(eq(emergencyAlerts.requestId, requestId))
        }

        // Notify related parties
        await tx.insert(memberNotifications).values({
          id: randomUUID(),
          userId: request[0].userId,
          category: 'REQUESTS',
          title: 'Request fulfilled',
          message: `Your request for ${request[0].bloodGroup} has been fulfilled`,
          relatedRequestId: requestId,
          createdAt: now,
        })
      })

      revalidatePath('/dashboard')
      revalidatePath('/admin')

      return NextResponse.json({ success: true, newStatus: 'FULFILLED' })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('[api/requests POST] Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
