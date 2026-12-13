import type { Metadata } from 'next'
import { OnboardingForm } from '@/components/auth/onboarding-form'

export const metadata: Metadata = { title: 'Try onboarding | Hemo Orbit' }

export default function OnboardingDemoPage() {
  return <OnboardingForm name="Demo User" demoMode />
}
