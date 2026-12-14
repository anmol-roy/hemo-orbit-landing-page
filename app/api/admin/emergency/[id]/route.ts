import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { bloodRequests, donorResponses } from '@/lib/db/schema'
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
    const requests = await db
      .select()
      .from(bloodRequests)
      .where(eq(bloodRequests.id, requestId))
      .limit(1)

    if (requests.length === 0) {
      return new Response(JSON.stringify({ error: 'Request not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const bloodRequest = requests[0]

    // Fetch donor responses
    const responses = await db
      .select()
      .from(donorResponses)
      .where(eq(donorResponses.requestId, requestId))

    // Calculate stats
    const stats = {
      respondedDonors: responses.filter(r => r.status === 'ACCEPTED').length,
      pendingResponses: responses.filter(r => r.status === 'PENDING').length,
    }

    return new Response(
      JSON.stringify({
        request: {
          id: bloodRequest.id,
          patientName: bloodRequest.patientName,
          bloodGroup: bloodRequest.bloodGroup,
          units: bloodRequest.units,
          urgency: bloodRequest.urgency,
          hospitalName: bloodRequest.hospitalName,
          hospitalAddress: bloodRequest.hospitalAddress,
          state: bloodRequest.state,
          city: bloodRequest.city,
          pincode: bloodRequest.pincode,
          requiredDate: bloodRequest.requiredDate,
          contactPhone: bloodRequest.contactPhone,
          message: bloodRequest.message,
          status: bloodRequest.status,
          createdAt: bloodRequest.createdAt,
        },
        stats,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    console.error('Error fetching emergency data:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
