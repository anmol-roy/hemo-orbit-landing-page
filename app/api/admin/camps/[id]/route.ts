import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { donationCamps, campRegistrations, user } from '@/lib/db/schema'
import { eq, inArray } from 'drizzle-orm'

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
    const campId = resolvedParams.id

    // Fetch camp
    const camps = await db
      .select()
      .from(donationCamps)
      .where(eq(donationCamps.id, campId))
      .limit(1)

    if (camps.length === 0) {
      return new Response(JSON.stringify({ error: 'Camp not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const camp = camps[0]

    // Fetch registrations with member details
    const registrations = await db
      .select()
      .from(campRegistrations)
      .where(eq(campRegistrations.campId, campId))

    const memberIds = registrations.map(r => r.memberId)
    const members = memberIds.length > 0
      ? await db.select().from(user).where(inArray(user.id, memberIds))
      : []

    const memberMap = new Map(
      members.map(m => [m.id, { name: m.name, email: m.email, phoneNumber: m.phoneNumber }])
    )

    const registrationsWithDetails = registrations.map(r => ({
      ...r,
      memberName: memberMap.get(r.memberId)?.name || 'Unknown',
      email: memberMap.get(r.memberId)?.email || '',
      phoneNumber: memberMap.get(r.memberId)?.phoneNumber || '',
    }))

    return new Response(
      JSON.stringify({
        camp,
        registrations: registrationsWithDetails,
        registrationCount: registrations.length,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    console.error('Get camp error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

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
    const campId = resolvedParams.id
    const body = await request.json()
    const { status, name, description, registrationCapacity } = body

    const updateData: any = { updatedAt: new Date() }
    if (status) updateData.status = status
    if (name) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (registrationCapacity !== undefined) updateData.registrationCapacity = registrationCapacity

    if (status === 'COMPLETED') {
      updateData.completedAt = new Date()
    }

    await db.update(donationCamps).set(updateData).where(eq(donationCamps.id, campId))

    return new Response(JSON.stringify({ message: 'Camp updated' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Update camp error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
