import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { session } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params
    const auth_session = await auth.api.getSession({ headers: await headers() })

    if (!auth_session?.user || auth_session.user.role !== 'ADMIN') {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const sessionId = resolvedParams.id

    // Verify the session belongs to the current user
    const targetSession = await db
      .select()
      .from(session)
      .where(
        and(
          eq(session.id, sessionId),
          eq(session.userId, auth_session.user.id)
        )
      )
      .limit(1)

    if (targetSession.length === 0) {
      return new Response(JSON.stringify({ error: 'Session not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Delete the session
    await db.delete(session).where(eq(session.id, sessionId))

    return new Response(
      JSON.stringify({ message: 'Session logged out successfully' }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    console.error('Session logout error:', error)
    return new Response(JSON.stringify({ message: 'Failed to logout session' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
