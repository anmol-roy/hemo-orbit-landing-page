import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { supportTickets, supportReplies, user } from '@/lib/db/schema'
import { eq, sql, inArray } from 'drizzle-orm'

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
    const ticketId = resolvedParams.id

    // Fetch ticket
    const tickets = await db
      .select()
      .from(supportTickets)
      .where(eq(supportTickets.id, ticketId))
      .limit(1)

    if (tickets.length === 0) {
      return new Response(JSON.stringify({ error: 'Ticket not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const ticket = tickets[0]

    // Fetch replies
    const replies = await db
      .select()
      .from(supportReplies)
      .where(eq(supportReplies.ticketId, ticketId))
      .orderBy(supportReplies.createdAt)

    // Fetch user names for replies
    const userIds = replies.map(r => r.userId)
    const users = userIds.length > 0
      ? await db.select().from(user).where(inArray(user.id, userIds))
      : []

    const userMap = new Map(users.map(u => [u.id, { name: u.name, email: u.email }]))

    const repliesWithNames = replies.map(r => ({
      ...r,
      userName: userMap.get(r.userId)?.name || 'Unknown',
      userEmail: userMap.get(r.userId)?.email,
    }))

    return new Response(
      JSON.stringify({
        ticket,
        replies: repliesWithNames,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    console.error('Get ticket error:', error)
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
    const ticketId = resolvedParams.id
    const body = await request.json()
    const { status, priority } = body

    if (!status && !priority) {
      return new Response(JSON.stringify({ error: 'No fields to update' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Update ticket
    const updateData: any = { updatedAt: new Date() }
    if (status) updateData.status = status
    if (priority) updateData.priority = priority
    if (status === 'RESOLVED') updateData.resolvedAt = new Date()

    await db.update(supportTickets).set(updateData).where(eq(supportTickets.id, ticketId))

    return new Response(JSON.stringify({ message: 'Ticket updated' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Update ticket error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
