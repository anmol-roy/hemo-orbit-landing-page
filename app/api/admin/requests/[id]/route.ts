import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { bloodRequests, donorResponses, user } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

export async function GET(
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

    // Fetch blood request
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

    // Fetch donor responses with donor info
    const responses = await db
      .select({
        id: donorResponses.id,
        donorUserId: donorResponses.donorUserId,
        donorName: user.name,
        donorCity: user.city,
        donorState: user.state,
        status: donorResponses.status,
        responseMessage: donorResponses.responseMessage,
        createdAt: donorResponses.createdAt,
      })
      .from(donorResponses)
      .innerJoin(user, eq(donorResponses.donorUserId, user.id))
      .where(eq(donorResponses.requestId, requestId))

    return new Response(
      JSON.stringify({
        request: {
          id: bloodRequest[0].id,
          patientName: bloodRequest[0].patientName,
          bloodGroup: bloodRequest[0].bloodGroup,
          units: bloodRequest[0].units,
          urgency: bloodRequest[0].urgency,
          hospitalName: bloodRequest[0].hospitalName,
          hospitalAddress: bloodRequest[0].hospitalAddress,
          state: bloodRequest[0].state,
          city: bloodRequest[0].city,
          pincode: bloodRequest[0].pincode,
          requiredDate: bloodRequest[0].requiredDate,
          contactPhone: bloodRequest[0].contactPhone,
          message: bloodRequest[0].message,
          status: bloodRequest[0].status,
          createdAt: bloodRequest[0].createdAt,
        },
        donors: responses,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    console.error('Error fetching request details:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
