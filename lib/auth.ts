import { APIError, betterAuth } from 'better-auth'
import { pool } from '@/lib/db'
import { sendAuthEmail } from '@/lib/auth-email'

const internationalPhonePattern = /^\+[1-9]\d{7,14}$/
const configuredTrustedOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

export const auth = betterAuth({
  database: pool,
  baseURL:
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.V0_RUNTIME_URL),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    sendResetPassword: async ({ user, url }) => {
      await sendAuthEmail({
        to: user.email,
        subject: 'Reset your Hemo Orbit password',
        actionUrl: url,
        actionLabel: 'Reset password',
      })
    },
  },
  emailVerification: {
    sendOnSignUp: false,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendAuthEmail({
        to: user.email,
        subject: 'Verify your Hemo Orbit email',
        actionUrl: url,
        actionLabel: 'Verify email',
      })
    },
  },
  user: {
    additionalFields: {
      phoneNumber: { type: 'string', required: true, input: true },
      role: { type: 'string', required: true, defaultValue: 'MEMBER', input: false },
      capabilities: { type: 'string', required: false, input: false },
      onboardingComplete: { type: 'boolean', required: true, defaultValue: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (newUser) => {
          if (typeof newUser.name !== 'string' || newUser.name.trim().length < 2 || newUser.name.trim().length > 120) {
            throw new APIError('BAD_REQUEST', { message: 'Enter a valid name.' })
          }
          if (typeof newUser.phoneNumber !== 'string' || !internationalPhonePattern.test(newUser.phoneNumber)) {
            throw new APIError('BAD_REQUEST', { message: 'Enter a valid international phone number.' })
          }

          return {
            data: {
              ...newUser,
              name: newUser.name.trim(),
              role: 'MEMBER',
              capabilities: null,
              onboardingComplete: false,
            },
          }
        },
      },
    },
  },
  trustedOrigins: [
    ...configuredTrustedOrigins,
    ...(process.env.NODE_ENV === 'development'
      ? [
          'http://localhost:3000',
          ...(process.env.V0_RUNTIME_URL ? [process.env.V0_RUNTIME_URL] : []),
          ...(process.env.V0_DEV_APP_URL ? [process.env.V0_DEV_APP_URL] : []),
          ...(process.env.V0_BUILD_URL ? [process.env.V0_BUILD_URL] : []),
          ...(process.env.V0_SANDBOX_URL ? [process.env.V0_SANDBOX_URL] : []),
        ]
      : []),
    ...(process.env.NODE_ENV === 'production'
      ? [
          ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
          ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
            : []),
        ]
      : []),
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  ...(process.env.NODE_ENV === 'development'
    ? {
        advanced: {
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        },
      }
    : {}),
})
