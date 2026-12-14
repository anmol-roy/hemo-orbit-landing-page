import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user, bloodRequests } from '@/lib/db/schema'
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
    const userId = resolvedParams.id

    // Fetch user details
    const users = await db
      .select()
      .from(user)
      .where(eq(user.id, userId))
      .limit(1)

    if (users.length === 0) {
      return new Response(JSON.stringify({ error: 'User not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const userData = users[0]

    // Fetch user's blood requests
    const userRequests = await db
      .select()
      .from(bloodRequests)
      .where(eq(bloodRequests.userId, userId))

    // Calculate stats
    const stats = {
      totalRequests: userRequests.length,
      activeRequests: userRequests.filter(r => r.status === 'PENDING').length,
      fulfilledRequests: userRequests.filter(r => r.status === 'FULFILLED').length,
    }

    return new Response(
      JSON.stringify({
        user: {
          id: userData.id,
          name: userData.name,
          email: userData.email,
          phoneNumber: userData.phoneNumber,
          bloodGroup: userData.bloodGroup,
          city: userData.city,
          state: userData.state,
          pincode: userData.pincode,
          createdAt: userData.createdAt,
          onboardingComplete: userData.onboardingComplete,
        },
        requests: userRequests.map(r => ({
          id: r.id,
          bloodGroup: r.bloodGroup,
          units: r.units,
          hospitalName: r.hospitalName,
          city: r.city,
          status: r.status,
          urgency: r.urgency,
          createdAt: r.createdAt,
        })),
        stats,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    console.error('Error fetching recipient data:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
