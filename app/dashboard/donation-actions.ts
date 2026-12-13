'use server'

import { randomUUID } from 'node:crypto'
import { eq, and, desc } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { donationRecords, memberNotifications, memberPreferences, user } from '@/lib/db/schema'

async function getMemberId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== 'MEMBER' || !session.user.onboardingComplete) {
    throw new Error('Your session has expired. Please sign in again.')
  }
  return session.user.id
}

const isString = (value: unknown): value is string => typeof value === 'string'

/**
 * Create a new donation record
 * Typically called by donor after completing a donation
 */
export async function createDonationRecord(input: unknown) {
  const donorUserId = await getMemberId()

  if (!input || typeof input !== 'object') {
    return { error: 'Review donation details.' }
  }

  const data = input as Record<string, unknown>
  const units = Number(data.units) ?? 0
  const bloodGroup = isString(data.bloodGroup) ? data.bloodGroup : ''
  const donationDate = isString(data.donationDate) ? data.donationDate : ''
  const requestId = isString(data.requestId) ? data.requestId : ''
  const recipientUserId = isString(data.recipientUserId) ? data.recipientUserId : ''

  // Validate inputs
  if (!Number.isInteger(units) || units < 1 || units > 20) {
    return { error: 'Donation units must be between 1 and 20.' }
  }
  if (!bloodGroup || !/^(A|B|AB|O)[+-]$/.test(bloodGroup)) {
    return { error: 'Enter a valid blood group.' }
  }
  if (!donationDate || !/^\d{4}-\d{2}-\d{2}$/.test(donationDate)) {
    return { error: 'Enter a valid donation date.' }
  }
  if (donationDate > new Date().toISOString().slice(0, 10)) {
    return { error: 'Donation date cannot be in the future.' }
  }

  try {
    // Verify donor has matching blood group
    const donor = await db.select().from(user).where(eq(user.id, donorUserId)).limit(1)
    if (!donor.length || donor[0].bloodGroup !== bloodGroup) {
      return { error: 'Blood group does not match your profile.' }
    }

    // Create donation record
    const recordId = randomUUID()
    const now = new Date()

    await db.transaction(async (tx) => {
      await tx.insert(donationRecords).values({
        id: recordId,
        requestId: requestId || null,
        donorUserId,
        recipientUserId: recipientUserId || null,
        units,
        bloodGroup,
        donationDate,
        status: 'PENDING',
      })

      // Update donor's last donation date if confirmed
      await tx.update(memberPreferences).set({
        lastDonationDate: donationDate,
        updatedAt: now,
      }).where(eq(memberPreferences.userId, donorUserId))

      // Notify recipient if connected to request
      if (recipientUserId) {
        await tx.insert(memberNotifications).values({
          id: randomUUID(),
          userId: recipientUserId,
          category: 'DONATIONS',
          title: 'Donation recorded',
          message: `A donation of ${units} units (${bloodGroup}) has been recorded.`,
          relatedRequestId: requestId || undefined,
          createdAt: now,
        })
      }
    })

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/donate')
    revalidatePath('/dashboard/notifications')

    return { success: true, recordId }
  } catch (error) {
    console.error('[donation] Failed to create donation record', error)
    return { error: 'Donation record could not be created. Please try again.' }
  }
}

/**
 * Confirm a donation record as completed
 * Can be confirmed by the donor or by the recipient
 */
export async function confirmDonation(recordId: string, confirmedBy?: string) {
  const userId = await getMemberId()

  if (!isString(recordId) || recordId.length > 80) {
    return { error: 'Invalid donation record ID.' }
  }

  try {
    // Get donation record
    const record = await db.select().from(donationRecords)
      .where(eq(donationRecords.id, recordId))
      .limit(1)
    
    if (!record.length) {
      return { error: 'Donation record not found.' }
    }

    const donation = record[0]

    // Check authorization (must be donor or recipient)
    if (donation.donorUserId !== userId && donation.recipientUserId !== userId) {
      return { error: 'Unauthorized: you are not associated with this donation.' }
    }

    if (donation.status === 'CONFIRMED') {
      return { error: 'This donation has already been confirmed.' }
    }

    const now = new Date()

    // Confirm donation
    await db.transaction(async (tx) => {
      await tx.update(donationRecords).set({
        status: 'CONFIRMED',
        confirmedBy: confirmedBy || userId,
        confirmedAt: now,
        updatedAt: now,
      }).where(eq(donationRecords.id, recordId))

      // Notify both parties
      if (donation.donorUserId !== userId) {
        await tx.insert(memberNotifications).values({
          id: randomUUID(),
          userId: donation.donorUserId,
          category: 'DONATIONS',
          title: 'Donation confirmed',
          message: `Your donation record has been confirmed by the recipient.`,
          createdAt: now,
        })
      }

      if (donation.recipientUserId && donation.recipientUserId !== userId) {
        await tx.insert(memberNotifications).values({
          id: randomUUID(),
          userId: donation.recipientUserId,
          category: 'DONATIONS',
          title: 'Donation confirmed',
          message: `A donation has been confirmed by the donor.`,
          createdAt: now,
        })
      }
    })

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/donate')
    revalidatePath('/dashboard/notifications')

    return { success: true }
  } catch (error) {
    console.error('[donation] Failed to confirm donation', error)
    return { error: 'Donation could not be confirmed. Please try again.' }
  }
}

/**
 * Get donation history for current user (as donor)
 */
export async function getDonationHistory() {
  const donorUserId = await getMemberId()

  try {
    const records = await db.select({
      id: donationRecords.id,
      units: donationRecords.units,
      bloodGroup: donationRecords.bloodGroup,
      donationDate: donationRecords.donationDate,
      status: donationRecords.status,
      requestId: donationRecords.requestId,
      confirmedAt: donationRecords.confirmedAt,
    }).from(donationRecords)
      .where(eq(donationRecords.donorUserId, donorUserId))
      .orderBy(desc(donationRecords.donationDate))
      .limit(50)

    // Calculate donation stats
    const confirmed = records.filter((r) => r.status === 'CONFIRMED')
    const totalUnits = confirmed.reduce((sum, r) => sum + (r.units || 0), 0)

    return {
      records,
      stats: {
        totalDonations: confirmed.length,
        totalUnits,
        pendingConfirmation: records.filter((r) => r.status === 'PENDING').length,
      },
    }
  } catch (error) {
    console.error('[donation] Failed to get donation history', error)
    return { error: 'Could not retrieve donation history.', records: [], stats: {} }
  }
}

/**
 * Get received donations for current user (as recipient)
 */
export async function getReceivedDonations() {
  const recipientUserId = await getMemberId()

  try {
    const records = await db.select({
      id: donationRecords.id,
      units: donationRecords.units,
      bloodGroup: donationRecords.bloodGroup,
      donationDate: donationRecords.donationDate,
      status: donationRecords.status,
      requestId: donationRecords.requestId,
      confirmedAt: donationRecords.confirmedAt,
      donorName: user.name,
      donorCity: user.city,
    }).from(donationRecords)
      .innerJoin(user, eq(donationRecords.donorUserId, user.id))
      .where(eq(donationRecords.recipientUserId, recipientUserId))
      .orderBy(desc(donationRecords.donationDate))
      .limit(50)

    // Mask donor names for privacy
    const maskedRecords = records.map((r) => ({
      ...r,
      donorName: r.donorName.split(' ')[0] + ' ' + (r.donorName.split(' ')[1]?.[0] ?? '') + '.',
    }))

    // Calculate stats
    const confirmed = maskedRecords.filter((r) => r.status === 'CONFIRMED')
    const totalUnits = confirmed.reduce((sum, r) => sum + (r.units || 0), 0)

    return {
      records: maskedRecords,
      stats: {
        totalDonationsReceived: confirmed.length,
        totalUnitsReceived: totalUnits,
      },
    }
  } catch (error) {
    console.error('[donation] Failed to get received donations', error)
    return { error: 'Could not retrieve donation history.', records: [], stats: {} }
  }
}

/**
 * Get donation statistics for current donor
 */
export async function getDonationStats() {
  const donorUserId = await getMemberId()

  try {
    const records = await db.select().from(donationRecords)
      .where(eq(donationRecords.donorUserId, donorUserId))

    const confirmed = records.filter((r) => r.status === 'CONFIRMED')
    const pending = records.filter((r) => r.status === 'PENDING')

    const stats = {
      totalRecorded: records.length,
      totalConfirmed: confirmed.length,
      totalPending: pending.length,
      totalUnits: confirmed.reduce((sum, r) => sum + (r.units || 0), 0),
      lastDonationDate: confirmed.length > 0
        ? new Date(confirmed[confirmed.length - 1].donationDate!).toLocaleDateString()
        : 'Never',
    }

    return { stats }
  } catch (error) {
    console.error('[donation] Failed to get donation stats', error)
    return { error: 'Could not retrieve donation statistics.', stats: {} }
  }
}
