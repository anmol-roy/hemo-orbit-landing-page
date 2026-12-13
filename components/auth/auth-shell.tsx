import Image from 'next/image'
import Link from 'next/link'
import { HeartPulse } from 'lucide-react'
import type { ReactNode } from 'react'

type AuthShellProps = {
  children: ReactNode
  eyebrow?: string
  title: string
  description: string
  formTitle: string
  formDescription?: string
  footer?: ReactNode
}

export function AuthShell({
  children,
  eyebrow = 'Connecting donors. Saving lives.',
  title,
  description,
  formTitle,
  formDescription,
  footer,
}: AuthShellProps) {
  return (
    <main className="auth-page">
      <aside className="auth-aside">
        <Link href="/" className="brand auth-brand" aria-label="Hemo Orbit home">
          <span className="brand-mark"><HeartPulse aria-hidden="true" /></span>
          <span>hemo<span className="brand-light">orbit</span></span>
        </Link>
        <div className="auth-story">
          <span className="auth-eyebrow"><span className="pulse-dot" />{eyebrow}</span>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <div className="auth-illustration">
          <Image
            src="/hemo-donation.png"
            alt="A healthcare professional supporting a blood donor"
            fill
            sizes="(max-width: 900px) 100vw, 44vw"
            priority
          />
          <div className="auth-image-caption">
            <span className="auth-caption-icon"><HeartPulse aria-hidden="true" /></span>
            <span><strong>Every drop matters.</strong><small>Every person makes a difference.</small></span>
          </div>
        </div>
        <p className="auth-tagline">Connecting Donors. Saving Lives.</p>
      </aside>
      <section className="auth-main" aria-labelledby="auth-form-title">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            <Link href="/" className="brand" aria-label="Hemo Orbit home">
              <span className="brand-mark"><HeartPulse aria-hidden="true" /></span>
              <span>hemo<span className="brand-light">orbit</span></span>
            </Link>
          </div>
          <div className="auth-form-heading">
            <span className="auth-form-kicker">HEMO ORBIT</span>
            <h2 id="auth-form-title">{formTitle}</h2>
            {formDescription && <p>{formDescription}</p>}
          </div>
          {children}
          {footer && <div className="auth-footer">{footer}</div>}
        </div>
      </section>
    </main>
  )
}
