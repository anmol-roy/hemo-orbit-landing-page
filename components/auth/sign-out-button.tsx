'use client'

import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'

interface SignOutButtonProps {
  className?: string
}

export function SignOutButton({ className = 'auth-sign-out' }: SignOutButtonProps) {
  const router = useRouter()

  async function handleSignOut() {
    await authClient.signOut()
    router.replace('/login')
    router.refresh()
  }

  return (
    <button className={className} type="button" onClick={handleSignOut}>
      Sign out
    </button>
  )
}
