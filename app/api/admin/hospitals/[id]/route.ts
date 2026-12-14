import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { hospitalRecords } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user || session.user.role !== 'ADMIN') {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const resolvedParams = await params
    const hospitalId = resolvedParams.id

    // Fetch hospital by ID
    const hospitals = await db
      .select()
      .from(hospitalRecords)
      .where(eq(hospitalRecords.id, hospitalId))
      .limit(1)

    if (hospitals.length === 0) {
      return new Response(JSON.stringify({ error: 'Hospital not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const hospital = hospitals[0]

    return new Response(
      JSON.stringify({
        id: hospital.id,
        name: hospital.name,
        registrationNumber: hospital.registrationNumber,
        hospitalType: hospital.hospitalType,
        contactPerson: hospital.contactPerson,
        address: hospital.address,
        city: hospital.city,
        state: hospital.state,
        pincode: hospital.pincode,
        contactNumber: hospital.contactNumber,
        email: hospital.email,
        bloodServices: hospital.bloodServices,
        operatingHours: hospital.operatingHours,
        verified: hospital.verified,
        status: hospital.status,
        createdAt: hospital.createdAt,
        updatedAt: hospital.updatedAt,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    console.error('Error fetching hospital:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user || session.user.role !== 'ADMIN') {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const resolvedParams = await params
    const hospitalId = resolvedParams.id

    // Verify hospital exists
    const hospitals = await db
      .select()
      .from(hospitalRecords)
      .where(eq(hospitalRecords.id, hospitalId))
      .limit(1)

    if (hospitals.length === 0) {
      return new Response(JSON.stringify({ error: 'Hospital not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Parse request body for updates
    const body = await request.json()
    const { status, verified } = body

    if (status === undefined && verified === undefined) {
      return new Response(JSON.stringify({ error: 'No fields to update' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Build update object (only include fields that are provided)
    const updates: any = { updatedAt: new Date() }
    if (status !== undefined) updates.status = status
    if (verified !== undefined) updates.verified = verified

    // Update hospital
    await db
      .update(hospitalRecords)
      .set(updates)
      .where(eq(hospitalRecords.id, hospitalId))

    // Fetch updated hospital
    const updated = await db
      .select()
      .from(hospitalRecords)
      .where(eq(hospitalRecords.id, hospitalId))
      .limit(1)

    if (updated.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Failed to fetch updated hospital' }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    }

    const hospital = updated[0]

    return new Response(
      JSON.stringify({
        id: hospital.id,
        name: hospital.name,
        registrationNumber: hospital.registrationNumber,
        hospitalType: hospital.hospitalType,
        contactPerson: hospital.contactPerson,
        address: hospital.address,
        city: hospital.city,
        state: hospital.state,
        pincode: hospital.pincode,
        contactNumber: hospital.contactNumber,
        email: hospital.email,
        bloodServices: hospital.bloodServices,
        operatingHours: hospital.operatingHours,
        verified: hospital.verified,
        status: hospital.status,
        createdAt: hospital.createdAt,
        updatedAt: hospital.updatedAt,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    console.error('Error updating hospital:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
