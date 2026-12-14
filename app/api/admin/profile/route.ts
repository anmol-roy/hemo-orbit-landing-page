import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user, session } from '@/lib/db/schema'
import { eq, desc } from 'drizzle-orm'

export async function GET() {
  try {
    const session_obj = await auth.api.getSession({ headers: await headers() })

    if (!session_obj?.user || session_obj.user.role !== 'ADMIN') {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Fetch admin user
    const adminUsers = await db
      .select()
      .from(user)
      .where(eq(user.id, session_obj.user.id))
      .limit(1)

    if (adminUsers.length === 0) {
      return new Response(JSON.stringify({ error: 'User not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const adminUser = adminUsers[0]

    // Fetch sessions
    const sessions = await db
      .select()
      .from(session)
      .where(eq(session.userId, session_obj.user.id))
      .orderBy(desc(session.createdAt))
      .limit(10)

    // Format sessions for response
    const formattedSessions = sessions.map((s) => ({
      id: s.id,
      userAgent: s.userAgent || 'Unknown Device',
      ipAddress: s.ipAddress || 'Unknown',
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      isCurrent: s.token === session_obj.session?.token,
    }))

    return new Response(
      JSON.stringify({
        user: {
          id: adminUser.id,
          name: adminUser.name,
          email: adminUser.email,
          phoneNumber: adminUser.phoneNumber,
          role: adminUser.role,
          createdAt: adminUser.createdAt,
          emailVerified: adminUser.emailVerified,
        },
        sessions: formattedSessions,
        preferences: {
          bloodRequests: true,
          emergencyAlerts: true,
          memberRegistrations: true,
          supportTickets: true,
          donorResponses: true,
          systemNotifications: true,
        },
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    console.error('Profile fetch error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
