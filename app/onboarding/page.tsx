import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { OnboardingForm } from '@/components/auth/onboarding-form'
import { auth } from '@/lib/auth'

export default async function OnboardingPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/login')
  if (session.user.role === 'ADMIN') redirect('/admin')
  if (session.user.onboardingComplete) redirect('/dashboard')

  return <OnboardingForm name={session.user.name} />
}
