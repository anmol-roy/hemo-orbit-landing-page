require('dotenv').config({ path: '.env.local' })
const { Pool } = require('pg')

console.log('Database URL:', process.env.DATABASE_URL ? 'Set ✓' : 'Not set ✗')

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

const sql = `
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
);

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
);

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
);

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
);

CREATE TABLE IF NOT EXISTS "session" (
  "id" text PRIMARY KEY,
  "expiresAt" timestamp with time zone NOT NULL,
  "token" text NOT NULL UNIQUE,
  "createdAt" timestamp with time zone NOT NULL DEFAULT now(),
  "updatedAt" timestamp with time zone NOT NULL DEFAULT now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);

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
);

CREATE TABLE IF NOT EXISTS "verification" (
  "id" text PRIMARY KEY,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expiresAt" timestamp with time zone NOT NULL,
  "createdAt" timestamp with time zone DEFAULT now(),
  "updatedAt" timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "member_notifications" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL,
  "category" text NOT NULL,
  "title" text NOT NULL,
  "message" text NOT NULL,
  "relatedRequestId" text,
  "readAt" timestamp with time zone,
  "createdAt" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "support_tickets" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL,
  "email" text NOT NULL,
  "topic" text NOT NULL,
  "message" text NOT NULL,
  "status" text NOT NULL DEFAULT 'OPEN',
  "createdAt" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "donor_responses" (
  "id" text PRIMARY KEY,
  "requestId" text NOT NULL,
  "donorUserId" text NOT NULL,
  "status" text NOT NULL DEFAULT 'PENDING',
  "responseMessage" text,
  "createdAt" timestamp with time zone NOT NULL DEFAULT now(),
  "updatedAt" timestamp with time zone NOT NULL DEFAULT now()
);
`

async function migrate() {
  try {
    console.log('Starting database migration...')
    console.log('Connecting to database...')
    
    // Test connection first
    await pool.query('SELECT NOW()')
    console.log('✓ Connected to database\n')
    
    // Split by semicolon and execute each statement
    const statements = sql.split(';').filter(s => s.trim())
    
    for (const statement of statements) {
      await pool.query(statement)
      const tableName = statement.match(/CREATE TABLE IF NOT EXISTS "(\w+)"/)?.[1]
      if (tableName) {
        console.log(`✓ Created table: ${tableName}`)
      }
    }
    
    console.log('\n✅ Database migration completed successfully!')
    await pool.end()
    process.exit(0)
  } catch (error) {
    console.error('❌ Migration failed:', error.message)
    console.error('Details:', error)
    await pool.end()
    process.exit(1)
  }
}

migrate()
