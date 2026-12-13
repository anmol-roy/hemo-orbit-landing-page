'use server'

import { headers } from 'next/headers'
import { auth } from '@/lib/auth'

/**
 * Server-side admin authorization check
 * Must be called on every admin page to verify ADMIN role
 */
export async function checkAdminAccess() {
  const session = await auth.api.getSession({ headers: await headers() })

  // Check if user is authenticated
  if (!session?.user) {
    return { authorized: false, error: 'Not authenticated' }
  }

  // Check if user has ADMIN role
  if (session.user.role !== 'ADMIN') {
    return { authorized: false, error: 'Not authorized' }
  }

  // Check if onboarding is complete (even for admins)
  if (!session.user.onboardingComplete) {
    return { authorized: false, error: 'Onboarding incomplete' }
  }

  return { authorized: true, user: session.user }
}

/**
 * Get current admin user
 * Returns null if not an admin or not authenticated
 */
export async function getCurrentAdmin() {
  const result = await checkAdminAccess()
  if (!result.authorized) return null
  return result.user
}

/**
 * Verify admin access and return user or redirect
 * Use this in layouts and pages that require admin access
 */
export async function getAdminUser() {
  const result = await checkAdminAccess()
  if (!result.authorized) {
    throw new Error('Admin access required')
  }
  return result.user
}

/**
 * Permission-based access control
 */
export function hasPermission(permissions: string | null, requiredPermission: string): boolean {
  if (!permissions) return false
  const permissionList = permissions.split(',').map((p) => p.trim())
  return permissionList.includes(requiredPermission) || permissionList.includes('*')
}

/**
 * Audit log helper
 */
export async function logAdminAction(
  adminId: string,
  action: string,
  affectedRecordType: string,
  affectedRecordId: string,
  reason?: string,
  metadata?: Record<string, unknown>,
) {
  // This will be called from server actions to log admin actions
  // Implementation in admin server actions
}
