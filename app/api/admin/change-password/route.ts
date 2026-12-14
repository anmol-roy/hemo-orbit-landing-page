import { headers } from 'next/headers'
import { auth } from '@/lib/auth'

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })

    if (!session?.user || session.user.role !== 'ADMIN') {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const body = await request.json()
    const { currentPassword, newPassword } = body

    // Validate inputs
    if (!currentPassword || !newPassword) {
      return new Response(JSON.stringify({ message: 'Missing required fields' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (newPassword.length < 8) {
      return new Response(JSON.stringify({ message: 'Password must be at least 8 characters' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Use better-auth to change password
    // This calls the internal auth API
    try {
      const result = await auth.api.changePassword({
        body: {
          currentPassword,
          newPassword,
        },
        headers: await headers(),
      } as any)

      return new Response(JSON.stringify({ message: 'Password changed successfully' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    } catch (authError) {
      console.error('Auth error:', authError)
      return new Response(JSON.stringify({ message: 'Invalid current password' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }
  } catch (error) {
    console.error('Password change error:', error)
    return new Response(JSON.stringify({ message: 'Failed to change password' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
