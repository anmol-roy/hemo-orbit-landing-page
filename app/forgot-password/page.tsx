import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AuthShell } from '@/components/auth/auth-shell'
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form'
import { auth } from '@/lib/auth'

export const metadata: Metadata = { title: 'Reset your password | Hemo Orbit' }

export default async function ForgotPasswordPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user) {
    if (session.user.role === 'ADMIN') redirect('/admin')
    redirect(session.user.onboardingComplete ? '/dashboard' : '/onboarding')
  }

  return (
    <AuthShell
      eyebrow="Here when you need us"
      title="Let’s get you back to your community."
      description="A secure recovery link will help you get back to the people and connections that matter."
      formTitle="Forgot your password?"
      formDescription="We’ll help you get back into your account."
    >
      <ForgotPasswordForm />
    </AuthShell>
  )
}
