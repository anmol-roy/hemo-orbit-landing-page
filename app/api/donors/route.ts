import { and, desc, eq, ilike } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { memberPreferences, user } from '@/lib/db/schema'

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const { bloodGroup, city, state, country, pincode, requestId } = body

    // Validate inputs
    if (bloodGroup && !bloodGroups.includes(bloodGroup)) {
      return NextResponse.json({ error: 'Invalid blood group' }, { status: 400 })
    }

    // Build query conditions
    const conditions = [
      eq(memberPreferences.donorAvailable, true),
      eq(memberPreferences.donationRequestsConsent, true),
      eq(user.role, 'MEMBER'),
      eq(user.onboardingComplete, true),
    ]

    if (bloodGroup) conditions.push(eq(user.bloodGroup, bloodGroup))
    if (city?.trim()) conditions.push(ilike(user.city, `%${city.trim().slice(0, 80)}%`))
    if (state?.trim()) conditions.push(ilike(user.state, `%${state.trim().slice(0, 80)}%`))
    if (country?.trim()) conditions.push(ilike(user.country, `%${country.trim().slice(0, 80)}%`))
    if (pincode?.trim()) conditions.push(ilike(user.pincode, `%${pincode.trim().slice(0, 10)}%`))

    // Execute query
    const matches = await db
      .select({
        id: user.id,
        name: user.name,
        bloodGroup: user.bloodGroup,
        city: user.city,
        state: user.state,
        verified: user.bloodGroupVerified,
        lastDonationDate: memberPreferences.lastDonationDate,
      })
      .from(user)
      .innerJoin(memberPreferences, eq(user.id, memberPreferences.userId))
      .where(and(...conditions))
      .orderBy(desc(memberPreferences.updatedAt))
      .limit(50)

    // Apply privacy rules: mask names and return sanitized data
    const sanitized = matches.map((m) => ({
      ...m,
      name: m.name.split(' ')[0] + ' ' + (m.name.split(' ')[1]?.[0] ?? '') + '.',
    }))

    return NextResponse.json({ matches: sanitized, count: sanitized.length })
  } catch (error) {
    console.error('[api/donors] Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
