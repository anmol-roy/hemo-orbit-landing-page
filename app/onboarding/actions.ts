'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { memberPreferences, user } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'

const participationTypes = ['DONATE', 'REQUEST', 'BOTH'] as const
const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const
const contactMethods = ['PHONE', 'EMAIL'] as const
type ParticipationType = (typeof participationTypes)[number]

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function optionalText(value: unknown, maxLength: number) {
  return value === '' || (isString(value) && value.length <= maxLength)
}

export async function completeMemberOnboarding(input: unknown) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return { error: 'Your session expired. Sign in to continue.' }
  if (session.user.role !== 'MEMBER') return { error: 'This onboarding flow is for member accounts.' }
  if (session.user.onboardingComplete) return { error: 'Your onboarding is already complete.' }
  if (!input || typeof input !== 'object') return { error: 'Review your details and try again.' }

  const data = input as Record<string, unknown>
  const participationType = data.participationType
  const gender = data.gender
  const country = data.country
  const state = data.state
  const city = data.city
  const locality = data.locality
  const pincode = data.pincode
  const dateOfBirth = data.dateOfBirth
  const bloodGroup = data.bloodGroup
  const donorContact = data.donorPreferredContactMethod
  const recipientContact = data.recipientPreferredContactMethod
  const donorAvailable = data.donorAvailable
  const recipientNotifications = data.recipientNotifications
  const donationRequestsConsent = data.donationRequestsConsent
  const preferredDonationLocation = data.preferredDonationLocation
  const lastDonationDate = data.lastDonationDate
  const emergencyContactName = data.emergencyContactName
  const emergencyContactPhone = data.emergencyContactPhone

  if (!participationTypes.includes(participationType as (typeof participationTypes)[number])) return { error: 'Choose how you want to participate.' }
  if (!isString(dateOfBirth) || !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || Number.isNaN(Date.parse(`${dateOfBirth}T00:00:00Z`)) || new Date(`${dateOfBirth}T00:00:00Z`) >= new Date()) return { error: 'Enter a valid date of birth in the past.' }
  if (!isString(country) || country.trim().length < 2 || country.length > 80) return { error: 'Enter a valid country.' }
  if (!isString(state) || state.trim().length < 2 || state.length > 80) return { error: 'Choose your state or union territory.' }
  if (!isString(city) || city.trim().length < 2 || city.length > 100) return { error: 'Enter a valid city.' }
  if (!isString(locality) || locality.trim().length < 2 || locality.length > 120) return { error: 'Enter your area or locality.' }
  if (!isString(pincode) || !/^[A-Za-z0-9 -]{4,10}$/.test(pincode.trim())) return { error: 'Enter a valid PIN code.' }
  if (gender !== '' && !['WOMAN', 'MAN', 'NON_BINARY', 'SELF_DESCRIBED', 'PREFER_NOT_TO_SAY'].includes(gender as string)) return { error: 'Choose a valid gender option.' }
  if (bloodGroup !== '' && !bloodGroups.includes(bloodGroup as (typeof bloodGroups)[number])) return { error: 'Choose a valid blood group or select “I don’t know”.' }

  const isDonor = participationType === 'DONATE' || participationType === 'BOTH'
  const isRecipient = participationType === 'REQUEST' || participationType === 'BOTH'
  if (isDonor && typeof donorAvailable !== 'boolean') return { error: 'Choose whether you are currently available to donate.' }
  if (isDonor && (!isString(donorContact) || !contactMethods.includes(donorContact as (typeof contactMethods)[number]))) return { error: 'Choose your preferred donor contact method.' }
  if (isDonor && (!isString(preferredDonationLocation) || preferredDonationLocation.trim().length < 2 || preferredDonationLocation.length > 160)) return { error: 'Enter your preferred donation location.' }
  if (isRecipient && (!isString(recipientContact) || !contactMethods.includes(recipientContact as (typeof contactMethods)[number]))) return { error: 'Choose your preferred recipient contact method.' }
  if (isRecipient && typeof recipientNotifications !== 'boolean') return { error: 'Choose your notification preference.' }
  if (!optionalText(lastDonationDate, 10) || (lastDonationDate !== '' && (!isString(lastDonationDate) || !/^\d{4}-\d{2}-\d{2}$/.test(lastDonationDate) || Number.isNaN(Date.parse(`${lastDonationDate}T00:00:00Z`)) || new Date(`${lastDonationDate}T00:00:00Z`) > new Date()))) return { error: 'Enter a valid last donation date.' }
  if (!optionalText(emergencyContactName, 120) || !optionalText(emergencyContactPhone, 32)) return { error: 'Emergency contact details are too long.' }
  if (emergencyContactPhone !== '' && !/^\+?[0-9 ()-]{7,20}$/.test(emergencyContactPhone as string)) return { error: 'Enter a valid emergency contact phone number.' }
  if (data.consent !== true) return { error: 'Confirm your information and agree to the terms and privacy policy.' }

  const now = new Date()
  const cleanDate = (value: unknown) => value === '' ? null : value as string

  try {
    await db.transaction(async (tx) => {
      await tx.update(user).set({
        dateOfBirth,
        gender: isString(gender) && gender ? gender : null,
        country: country.trim(),
        state: state.trim(),
        city: city.trim(),
        locality: locality.trim(),
        pincode: pincode.trim(),
        bloodGroup: isString(bloodGroup) && bloodGroup ? bloodGroup : null,
        bloodGroupVerified: false,
        participationType: participationType as ParticipationType,
        capabilities: participationType as ParticipationType,
        onboardingComplete: true,
        updatedAt: now,
      }).where(eq(user.id, session.user.id))

      await tx.insert(memberPreferences).values({
        userId: session.user.id,
        donorAvailable: isDonor ? donorAvailable as boolean : null,
        preferredDonationLocation: isDonor ? (preferredDonationLocation as string).trim() : null,
        donorPreferredContactMethod: isDonor ? donorContact as string : null,
        lastDonationDate: isDonor ? cleanDate(lastDonationDate) : null,
        donationRequestsConsent: isDonor ? donationRequestsConsent === true : false,
        recipientPreferredContactMethod: isRecipient ? recipientContact as string : null,
        emergencyContactName: isRecipient && isString(emergencyContactName) && emergencyContactName ? emergencyContactName.trim() : null,
        emergencyContactPhone: isRecipient && isString(emergencyContactPhone) && emergencyContactPhone ? emergencyContactPhone.trim() : null,
        recipientNotifications: isRecipient ? recipientNotifications as boolean : false,
        updatedAt: now,
      }).onConflictDoUpdate({
        target: memberPreferences.userId,
        set: {
          donorAvailable: isDonor ? donorAvailable as boolean : null,
          preferredDonationLocation: isDonor ? (preferredDonationLocation as string).trim() : null,
          donorPreferredContactMethod: isDonor ? donorContact as string : null,
          lastDonationDate: isDonor ? cleanDate(lastDonationDate) : null,
          donationRequestsConsent: isDonor ? donationRequestsConsent === true : false,
          recipientPreferredContactMethod: isRecipient ? recipientContact as string : null,
          emergencyContactName: isRecipient && isString(emergencyContactName) && emergencyContactName ? emergencyContactName.trim() : null,
          emergencyContactPhone: isRecipient && isString(emergencyContactPhone) && emergencyContactPhone ? emergencyContactPhone.trim() : null,
          recipientNotifications: isRecipient ? recipientNotifications as boolean : false,
          updatedAt: now,
        },
      })
    })
    return { success: true }
  } catch (error) {
    console.error('[onboarding] Failed to save member setup', error)
    return { error: 'We couldn’t save your setup. Please try again.' }
  }
}
