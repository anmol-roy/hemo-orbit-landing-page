import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/auth-shell'
import { ResetPasswordForm } from '@/components/auth/reset-password-form'

export const metadata: Metadata = { title: 'Choose a new password | Hemo Orbit' }

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string }>
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { token = '' } = await searchParams

  return (
    <AuthShell
      eyebrow="Account security"
      title="Choose a new password."
      description="A fresh password helps keep your Hemo Orbit account and community connections secure."
      formTitle="Reset your password"
      formDescription="Choose a new password for your account."
    >
      <ResetPasswordForm token={token} />
    </AuthShell>
  )
}
