import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AuthShell } from '@/components/auth/auth-shell'
import { LoginForm } from '@/components/auth/login-form'
import { auth } from '@/lib/auth'

export const metadata: Metadata = { title: 'Sign in | Hemo Orbit' }

export default async function LoginPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user) {
    if (session.user.role === 'ADMIN') redirect('/admin')
    redirect(session.user.onboardingComplete ? '/dashboard' : '/onboarding')
  }

  return (
    <AuthShell
      eyebrow="A community built around giving"
      title="Welcome Back to Hemo Orbit"
      description="Your next connection could save a life. Continue making a difference."
      formTitle="Sign in to your account"
      formDescription="Welcome back. Your community is here."
    >
      <LoginForm />
    </AuthShell>
  )
}
