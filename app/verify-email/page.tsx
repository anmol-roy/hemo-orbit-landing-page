import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AuthShell } from '@/components/auth/auth-shell'
import { VerifyEmailForm } from '@/components/auth/verify-email-form'
import { auth } from '@/lib/auth'

export const metadata: Metadata = { title: 'Verify your email | Hemo Orbit' }

type VerifyEmailPageProps = {
  searchParams: Promise<{ email?: string }>
}

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const [session, params] = await Promise.all([
    auth.api.getSession({ headers: await headers() }),
    searchParams,
  ])

  if (session?.user?.emailVerified) redirect(session.user.onboardingComplete ? '/dashboard' : '/onboarding')

  return (
    <AuthShell
      eyebrow="One more step"
      title="Your community is just around the corner."
      description="Confirm your email address to help keep your Hemo Orbit account secure."
      formTitle="Verify your email"
      formDescription="Check your inbox for a secure verification link."
    >
      <VerifyEmailForm initialEmail={params.email ?? session?.user?.email ?? ''} />
    </AuthShell>
  )
}
