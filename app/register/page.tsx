import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AuthShell } from '@/components/auth/auth-shell'
import { RegisterForm } from '@/components/auth/register-form'
import { auth } from '@/lib/auth'

export const metadata: Metadata = { title: 'Create an account | Hemo Orbit' }

export default async function RegisterPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user) {
    if (session.user.role === 'ADMIN') redirect('/admin')
    redirect(session.user.onboardingComplete ? '/dashboard' : '/onboarding')
  }

  return (
    <AuthShell
      eyebrow="One member account. Many ways to help."
      title="Join a community that shows up."
      description="Create your Hemo Orbit member account. Choose how you’d like to take part after you join."
      formTitle="Create your account"
      formDescription="A few details to get you started."
    >
      <RegisterForm />
    </AuthShell>
  )
}
