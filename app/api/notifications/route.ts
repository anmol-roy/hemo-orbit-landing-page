import { randomUUID } from 'node:crypto'
import { and, desc, eq, isNull } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { memberNotifications } from '@/lib/db/schema'

// GET /api/notifications - Get user notifications
export async function GET(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const unreadOnly = req.nextUrl.searchParams.get('unreadOnly') === 'true'

    const conditions = [eq(memberNotifications.userId, session.user.id)]
    if (unreadOnly) conditions.push(isNull(memberNotifications.readAt))

    const notifications = await db
      .select()
      .from(memberNotifications)
      .where(and(...conditions))
      .orderBy(desc(memberNotifications.createdAt))
      .limit(100)

    const unreadCount = await db
      .select()
      .from(memberNotifications)
      .where(and(eq(memberNotifications.userId, session.user.id), isNull(memberNotifications.readAt)))

    return NextResponse.json({
      notifications,
      unreadCount: unreadCount.length,
      total: notifications.length,
    })
  } catch (error) {
    console.error('[api/notifications GET] Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/notifications - Create notification (internal use)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { userId, category, title, message, relatedRequestId } = body

    if (!userId || !category || !title || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Deduplication check: Don't send duplicate notifications within 1 hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)

    const recent = await db
      .select()
      .from(memberNotifications)
      .where(
        and(
          eq(memberNotifications.userId, userId),
          eq(memberNotifications.category, category),
          eq(memberNotifications.relatedRequestId, relatedRequestId || ''),
        ),
      )
      .orderBy(desc(memberNotifications.createdAt))
      .limit(1)

    if (recent.length && recent[0].createdAt > oneHourAgo) {
      // Duplicate notification too recent, skip
      return NextResponse.json({ skipped: true, reason: 'Duplicate notification within 1 hour' })
    }

    const id = randomUUID()
    const now = new Date()

    await db.insert(memberNotifications).values({
      id,
      userId,
      category,
      title,
      message,
      relatedRequestId: relatedRequestId || null,
      createdAt: now,
    })

    revalidatePath('/dashboard/notifications')

    return NextResponse.json({ success: true, notificationId: id }, { status: 201 })
  } catch (error) {
    console.error('[api/notifications POST] Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
