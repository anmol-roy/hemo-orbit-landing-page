import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { campRegistrations } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

export async function POST(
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

    const body = await request.json()
    const { registrationId, attended } = body

    if (!registrationId || typeof attended !== 'boolean') {
      return new Response(JSON.stringify({ error: 'Invalid request' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const updateData: any = {
      status: attended ? 'ATTENDED' : 'REGISTERED',
      updatedAt: new Date(),
    }

    if (attended) {
      updateData.attendedAt = new Date()
    } else {
      updateData.attendedAt = null
    }

    await db
      .update(campRegistrations)
      .set(updateData)
      .where(eq(campRegistrations.id, registrationId))

    return new Response(JSON.stringify({ message: 'Attendance updated' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Update attendance error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
