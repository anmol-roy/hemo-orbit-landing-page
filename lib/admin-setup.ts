/**
 * Admin Setup Script
 * Creates initial administrator account
 * 
 * Note: This is a placeholder. In production, password hashing should be handled
 * through your authentication system (better-auth in this case).
 * 
 * Usage:
 * - Set environment variables: ADMIN_NAME, ADMIN_EMAIL, ADMIN_INITIAL_PASSWORD
 * - Run once during deployment
 * - Idempotent: safe to run multiple times
 */

import { db } from './db'
import { user, adminProfiles } from './db/schema'
import { eq } from 'drizzle-orm'

interface AdminSetupResult {
  success: boolean
  message: string
  adminId?: string
  isNew: boolean
}

export async function setupInitialAdmin(): Promise<AdminSetupResult> {
  try {
    const adminName = process.env.ADMIN_NAME
    const adminEmail = process.env.ADMIN_EMAIL
    const adminPassword = process.env.ADMIN_INITIAL_PASSWORD

    // Validate environment variables
    if (!adminName || !adminEmail || !adminPassword) {
      return {
        success: false,
        message:
          'Missing required environment variables: ADMIN_NAME, ADMIN_EMAIL, ADMIN_INITIAL_PASSWORD',
        isNew: false,
      }
    }

    // Check if admin already exists
    const existingAdmin = await db
      .select()
      .from(user)
      .where(eq(user.email, adminEmail))
      .then(res => res[0])

    if (existingAdmin) {
      if (existingAdmin.role === 'ADMIN') {
        return {
          success: true,
          message: 'Admin account already exists',
          adminId: existingAdmin.id,
          isNew: false,
        }
      } else {
        return {
          success: false,
          message: 'Email already registered as MEMBER. Cannot convert to ADMIN.',
          isNew: false,
        }
      }
    }

    // Create admin user account
    const adminId = `admin_${Date.now()}_${Math.random().toString(36).substring(7)}`

    await db.insert(user).values({
      id: adminId,
      name: adminName,
      email: adminEmail,
      phoneNumber: `admin_${Date.now()}`, // Placeholder
      emailVerified: true,
      role: 'ADMIN',
      onboardingComplete: true,
      bloodGroupVerified: false,
    })

    // Create admin profile
    const profileId = `profile_${Date.now()}_${Math.random().toString(36).substring(7)}`

    await db.insert(adminProfiles).values({
      id: profileId,
      userId: adminId,
      adminLevel: 'ADMIN',
      status: 'ACTIVE',
      appointedAt: new Date(),
    })

    // Note: Password hashing is handled by better-auth
    // The initial password should be set through the auth system

    return {
      success: true,
      message: `Admin account created successfully for ${adminEmail}. Use /admin/login with the credentials to sign in.`,
      adminId,
      isNew: true,
    }
  } catch (error) {
    console.error('Admin setup error:', error)
    return {
      success: false,
      message: `Admin setup failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      isNew: false,
    }
  }
}

/**
 * Run this during application startup to ensure initial admin exists
 * Call from your Next.js initialization script or deployment process
 */
export async function ensureInitialAdminExists() {
  if (process.env.NODE_ENV === 'production' || process.env.SETUP_ADMIN === 'true') {
    const result = await setupInitialAdmin()
    console.log('[Admin Setup]', result.message)
    return result
  }
}
