'use client'

import { Eye, EyeOff } from 'lucide-react'
import { useState, type InputHTMLAttributes, type ReactNode } from 'react'

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
  icon?: ReactNode
}

export function TextField({ label, error, icon, id, ...inputProps }: TextFieldProps) {
  return (
    <div className="auth-field" data-invalid={Boolean(error)}>
      <label htmlFor={id}>{label}</label>
      <div className="auth-input-wrap">
        {icon && <span className="auth-input-icon" aria-hidden="true">{icon}</span>}
        <input id={id} aria-invalid={Boolean(error)} {...inputProps} />
      </div>
      {error && <span className="auth-field-error" role="alert">{error}</span>}
    </div>
  )
}

type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'icon'>

export function PasswordField({ label, error, id, ...inputProps }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="auth-field" data-invalid={Boolean(error)}>
      <label htmlFor={id}>{label}</label>
      <div className="auth-input-wrap auth-password-wrap">
        <input id={id} type={visible ? 'text' : 'password'} aria-invalid={Boolean(error)} {...inputProps} />
        <button
          className="password-visibility"
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </div>
      {error && <span className="auth-field-error" role="alert">{error}</span>}
    </div>
  )
}

export function AuthFeedback({ kind, children }: { kind: 'error' | 'success'; children: ReactNode }) {
  return <p className={`auth-feedback auth-feedback-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</p>
}

export function SubmitButton({ children, pending }: { children: ReactNode; pending: boolean }) {
  return (
    <button className="auth-submit" type="submit" disabled={pending}>
      {pending && <span className="auth-spinner" aria-hidden="true" />}
      {pending ? 'Please wait…' : children}
    </button>
  )
}
