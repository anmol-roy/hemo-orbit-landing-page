'use server'

import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

/**
 * Server action to set admin role for a user
 * This is called after registration to make the new admin active
 */
export async function setAdminRole(email: string) {
  try {
    const result = await db
      .update(user)
      .set({
        role: 'ADMIN',
        onboardingComplete: true,
      })
      .where(eq(user.email, email))
      .returning()

    if (!result || result.length === 0) {
      return { error: 'User not found' }
    }

    return { success: true, user: result[0] }
  } catch (error) {
    console.error('Failed to set admin role:', error)
    return { error: 'Failed to set admin role' }
  }
}
