import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { supportReplies, supportTickets } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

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

    const resolvedParams = await params
    const ticketId = resolvedParams.id
    const body = await request.json()
    const { message } = body

    if (!message || typeof message !== 'string') {
      return new Response(JSON.stringify({ error: 'Invalid message' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (message.trim().length === 0 || message.trim().length > 5000) {
      return new Response(JSON.stringify({ error: 'Message must be between 1 and 5000 characters' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Create reply
    const replyId = randomUUID()
    const reply = {
      id: replyId,
      ticketId,
      userId: session.user.id,
      message: message.trim(),
      isAdmin: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    await db.insert(supportReplies).values(reply)

    // Update ticket updatedAt
    await db
      .update(supportTickets)
      .set({ updatedAt: new Date() })
      .where(eq(supportTickets.id, ticketId))

    return new Response(JSON.stringify(reply), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Create reply error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
