import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from '../lib/db/schema'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

export const db = drizzle(pool, { schema })

async function migrate() {
  try {
    console.log('Starting database migration...')

    // Create user table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "user" (
        "id" text PRIMARY KEY,
        "name" text NOT NULL,
        "email" text NOT NULL UNIQUE,
        "emailVerified" boolean NOT NULL DEFAULT false,
        "image" text,
        "createdAt" timestamp with time zone NOT NULL DEFAULT now(),
        "updatedAt" timestamp with time zone NOT NULL DEFAULT now(),
        "phoneNumber" text NOT NULL UNIQUE,
        "role" text NOT NULL DEFAULT 'MEMBER',
        "capabilities" text,
        "onboardingComplete" boolean NOT NULL DEFAULT false,
        "dateOfBirth" date,
        "gender" text,
        "country" text,
        "state" text,
        "city" text,
        "locality" text,
        "pincode" text,
        "bloodGroup" text,
        "bloodGroupVerified" boolean NOT NULL DEFAULT false,
        "participationType" text
      )
    `)
    console.log('✓ Created user table')

    // Create blood_requests table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "blood_requests" (
        "id" text PRIMARY KEY,
        "userId" text NOT NULL,
        "patientName" text NOT NULL,
        "bloodGroup" text NOT NULL,
        "units" integer NOT NULL,
        "urgency" text NOT NULL,
        "hospitalName" text NOT NULL,
        "hospitalAddress" text NOT NULL,
        "state" text NOT NULL,
        "city" text NOT NULL,
        "pincode" text NOT NULL,
        "requiredDate" date NOT NULL,
        "contactPhone" text NOT NULL,
        "message" text,
        "status" text NOT NULL DEFAULT 'PENDING',
        "createdAt" timestamp with time zone NOT NULL DEFAULT now(),
        "updatedAt" timestamp with time zone NOT NULL DEFAULT now()
      )
    `)
    console.log('✓ Created blood_requests table')

    // Create donation_records table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "donation_records" (
        "id" text PRIMARY KEY,
        "requestId" text,
        "donorUserId" text NOT NULL,
        "recipientUserId" text,
        "units" integer NOT NULL,
        "bloodGroup" text NOT NULL,
        "donationDate" date NOT NULL,
        "status" text NOT NULL DEFAULT 'PENDING',
        "confirmedBy" text,
        "confirmedAt" timestamp with time zone,
        "createdAt" timestamp with time zone NOT NULL DEFAULT now(),
        "updatedAt" timestamp with time zone NOT NULL DEFAULT now()
      )
    `)
    console.log('✓ Created donation_records table')

    // Create member_preferences table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "member_preferences" (
        "userId" text PRIMARY KEY,
        "donorAvailable" boolean,
        "preferredDonationLocation" text,
        "donorPreferredContactMethod" text,
        "lastDonationDate" date,
        "donationRequestsConsent" boolean NOT NULL DEFAULT false,
        "recipientPreferredContactMethod" text,
        "emergencyContactName" text,
        "emergencyContactPhone" text,
        "recipientNotifications" boolean NOT NULL DEFAULT true,
        "updatedAt" timestamp with time zone NOT NULL DEFAULT now()
      )
    `)
    console.log('✓ Created member_preferences table')

    // Create session table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "session" (
        "id" text PRIMARY KEY,
        "expiresAt" timestamp with time zone NOT NULL,
        "token" text NOT NULL UNIQUE,
        "createdAt" timestamp with time zone NOT NULL DEFAULT now(),
        "updatedAt" timestamp with time zone NOT NULL DEFAULT now(),
        "ipAddress" text,
        "userAgent" text,
        "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
      )
    `)
    console.log('✓ Created session table')

    // Create account table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "account" (
        "id" text PRIMARY KEY,
        "accountId" text NOT NULL,
        "providerId" text NOT NULL,
        "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
        "accessToken" text,
        "refreshToken" text,
        "idToken" text,
        "accessTokenExpiresAt" timestamp with time zone,
        "refreshTokenExpiresAt" timestamp with time zone,
        "scope" text,
        "password" text,
        "createdAt" timestamp with time zone NOT NULL DEFAULT now(),
        "updatedAt" timestamp with time zone NOT NULL DEFAULT now()
      )
    `)
    console.log('✓ Created account table')

    // Create verification table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "verification" (
        "id" text PRIMARY KEY,
        "identifier" text NOT NULL,
        "value" text NOT NULL,
        "expiresAt" timestamp with time zone NOT NULL,
        "createdAt" timestamp with time zone DEFAULT now(),
        "updatedAt" timestamp with time zone DEFAULT now()
      )
    `)
    console.log('✓ Created verification table')

    // Create member_notifications table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "member_notifications" (
        "id" text PRIMARY KEY,
        "userId" text NOT NULL,
        "category" text NOT NULL,
        "title" text NOT NULL,
        "message" text NOT NULL,
        "relatedRequestId" text,
        "readAt" timestamp with time zone,
        "createdAt" timestamp with time zone NOT NULL DEFAULT now()
      )
    `)
    console.log('✓ Created member_notifications table')

    // Create support_tickets table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "support_tickets" (
        "id" text PRIMARY KEY,
        "userId" text NOT NULL,
        "email" text NOT NULL,
        "topic" text NOT NULL,
        "message" text NOT NULL,
        "status" text NOT NULL DEFAULT 'OPEN',
        "createdAt" timestamp with time zone NOT NULL DEFAULT now()
      )
    `)
    console.log('✓ Created support_tickets table')

    // Create donor_responses table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "donor_responses" (
        "id" text PRIMARY KEY,
        "requestId" text NOT NULL,
        "donorUserId" text NOT NULL,
        "status" text NOT NULL DEFAULT 'PENDING',
        "responseMessage" text,
        "createdAt" timestamp with time zone NOT NULL DEFAULT now(),
        "updatedAt" timestamp with time zone NOT NULL DEFAULT now()
      )
    `)
    console.log('✓ Created donor_responses table')

    console.log('\n✅ Database migration completed successfully!')
    process.exit(0)
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  }
}

migrate()
