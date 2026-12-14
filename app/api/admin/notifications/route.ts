import { headers } from 'next/headers'
import { auth } from '@/lib/auth'

// In-memory storage for demo (would be database in production)
const notificationPreferences = new Map<string, Record<string, boolean>>()

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })

    if (!session?.user || session.user.role !== 'ADMIN') {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const preferences = await request.json()

    // Validate preferences
    const validKeys = [
      'bloodRequests',
      'emergencyAlerts',
      'memberRegistrations',
      'supportTickets',
      'donorResponses',
      'systemNotifications',
    ]

    for (const key of Object.keys(preferences)) {
      if (!validKeys.includes(key) || typeof preferences[key] !== 'boolean') {
        return new Response(JSON.stringify({ message: 'Invalid preferences' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        })
      }
    }

    // Save preferences (in-memory for now)
    notificationPreferences.set(session.user.id, preferences)

    return new Response(JSON.stringify({ message: 'Preferences saved', preferences }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Notification preferences error:', error)
    return new Response(JSON.stringify({ message: 'Failed to save preferences' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() })

    if (!session?.user || session.user.role !== 'ADMIN') {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const preferences = notificationPreferences.get(session.user.id) || {
      bloodRequests: true,
      emergencyAlerts: true,
      memberRegistrations: true,
      supportTickets: true,
      donorResponses: true,
      systemNotifications: true,
    }

    return new Response(JSON.stringify({ preferences }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Notification preferences error:', error)
    return new Response(JSON.stringify({ message: 'Failed to fetch preferences' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
