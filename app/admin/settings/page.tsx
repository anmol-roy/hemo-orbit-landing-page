'use client'

import { useEffect, useState } from 'react'
import { Lock, User, Bell, LogOut, Shield, Eye, EyeOff, Check, AlertCircle, Loader, Menu, X } from 'lucide-react'

type Section = 'profile' | 'security' | 'password' | 'notifications' | 'sessions'

interface AdminUser {
  id: string
  name: string
  email: string
  phoneNumber: string
  role: string
  createdAt: Date
  emailVerified: boolean
}

interface NotificationPreferences {
  bloodRequests: boolean
  emergencyAlerts: boolean
  memberRegistrations: boolean
  supportTickets: boolean
  donorResponses: boolean
  systemNotifications: boolean
}

interface Session {
  id: string
  userAgent?: string
  ipAddress?: string
  createdAt: Date
  expiresAt: Date
  isCurrent: boolean
}

export default function AdminSettingsPage() {
  const [section, setSection] = useState<Section>('profile')
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null)
  const [sessions, setSessions] = useState<Session[]>([])
  const [notifications, setNotifications] = useState<NotificationPreferences>({
    bloodRequests: true,
    emergencyAlerts: true,
    memberRegistrations: true,
    supportTickets: true,
    donorResponses: true,
    systemNotifications: true,
  })
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [passwordForm, setPasswordForm] = useState({
    current: '',
    new: '',
    confirm: '',
  })
  const [passwordValidation, setPasswordValidation] = useState<{
    errors: string[]
    strength: 'weak' | 'fair' | 'good' | 'strong'
  }>({ errors: [], strength: 'weak' })
  const [submitting, setSubmitting] = useState(false)

  // Fetch admin user data
  useEffect(() => {
    const fetchAdminUser = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/admin/profile')
        if (!response.ok) throw new Error('Failed to fetch profile')
        const data = await response.json()
        setAdminUser(data.user)
        setSessions(data.sessions || [])
        setNotifications(data.preferences || notifications)
      } catch (error) {
        console.error('Error fetching admin data:', error)
        setMessage({ type: 'error', text: 'Failed to load your profile' })
      } finally {
        setLoading(false)
      }
    }
    fetchAdminUser()
  }, [])

  // Password strength validation
  const validatePassword = (pwd: string) => {
    const errors: string[] = []
    if (pwd.length < 8) errors.push('At least 8 characters')
    if (!/[A-Z]/.test(pwd)) errors.push('One uppercase letter')
    if (!/[a-z]/.test(pwd)) errors.push('One lowercase letter')
    if (!/[0-9]/.test(pwd)) errors.push('One number')
    if (!/[!@#$%^&*]/.test(pwd)) errors.push('One special character (!@#$%^&*)')

    let strength: 'weak' | 'fair' | 'good' | 'strong' = 'weak'
    if (pwd.length >= 8) strength = 'fair'
    if (pwd.length >= 12) strength = 'good'
    if (pwd.length >= 16 && errors.length === 0) strength = 'strong'

    return { errors, strength }
  }

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setPasswordForm(prev => ({
      ...prev,
      [name]: value,
    }))
    if (name === 'new') {
      setPasswordValidation(validatePassword(value))
    }
  }

  const handleSubmitPassword = async (e: React.FormEvent) => {
    e.preventDefault()

    if (passwordForm.new !== passwordForm.confirm) {
      setMessage({ type: 'error', text: 'Passwords do not match' })
      return
    }

    if (passwordValidation.errors.length > 0) {
      setMessage({ type: 'error', text: 'Password does not meet requirements' })
      return
    }

    try {
      setSubmitting(true)
      const response = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwordForm.current,
          newPassword: passwordForm.new,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Failed to change password')
      }

      setMessage({ type: 'success', text: 'Password changed successfully' })
      setPasswordForm({ current: '', new: '', confirm: '' })
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to change password',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleNotificationChange = async (key: keyof NotificationPreferences) => {
    const updated = { ...notifications, [key]: !notifications[key] }
    setNotifications(updated)

    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      })

      if (!response.ok) {
        throw new Error('Failed to save preferences')
      }
      setMessage({ type: 'success', text: 'Preferences saved' })
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'Failed to save preferences',
      })
      setNotifications(notifications)
    }
  }

  const handleLogoutSession = async (sessionId: string) => {
    try {
      const response = await fetch(`/api/admin/sessions/${sessionId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to logout session')
      }

      setSessions(sessions.filter(s => s.id !== sessionId))
      setMessage({ type: 'success', text: 'Session logged out' })
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'Failed to logout session',
      })
    }
  }

  const NavItem = ({ id, label, icon: Icon }: { id: Section; label: string; icon: React.ReactNode }) => (
    <button
      onClick={() => {
        setSection(id)
        setSidebarOpen(false)
      }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        width: '100%',
        padding: '0.75rem 1rem',
        border: 'none',
        borderRadius: '0.5rem',
        textDecoration: 'none',
        backgroundColor: section === id ? 'rgba(220, 38, 38, 0.1)' : 'transparent',
        color: section === id ? '#dc2626' : 'var(--admin-text)',
        borderLeft: section === id ? '3px solid #dc2626' : '3px solid transparent',
        fontWeight: section === id ? 600 : 400,
        cursor: 'pointer',
        transition: 'all 0.2s',
        fontSize: '0.875rem',
      }}
    >
      {Icon}
      <span>{label}</span>
    </button>
  )

  if (loading) {
    return (
      <div className="admin-page">
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
          <Loader size={32} style={{ animation: 'spin 1s linear infinite' }} />
        </div>
      </div>
    )
  }

  return (
    <div className="admin-page">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
        }}
      >
        <div className="admin-page-header">
          <h1>Settings</h1>
          <p>Manage your administrator account and preferences</p>
        </div>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          style={{
            display: 'none',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            fontSize: '1.5rem',
          }}
          className="mobile-menu-btn"
        >
          {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {message && (
        <div
          style={{
            padding: '1rem',
            marginBottom: '1.5rem',
            borderRadius: '0.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            backgroundColor:
              message.type === 'success'
                ? 'rgba(16, 185, 129, 0.1)'
                : 'rgba(239, 68, 68, 0.1)',
            color: message.type === 'success' ? '#065f46' : '#7f1d1d',
            border: `1px solid ${message.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
          }}
        >
          {message.type === 'success' ? (
            <Check size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <div
        className="settings-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: '220px 1fr',
          gap: '2rem',
        }}
      >
        {/* Sidebar Navigation */}
        <nav
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          <NavItem id="profile" label="My Profile" icon={<User size={18} />} />
          <NavItem id="security" label="Account Security" icon={<Shield size={18} />} />
          <NavItem id="password" label="Change Password" icon={<Lock size={18} />} />
          <NavItem id="notifications" label="Notifications" icon={<Bell size={18} />} />
          <NavItem id="sessions" label="Active Sessions" icon={<LogOut size={18} />} />
        </nav>

        {/* Content Area */}
        <div>
          {section === 'profile' && adminUser && (
            <div className="admin-card">
              <h2 style={{ marginBottom: '1.5rem' }}>My Profile</h2>
              <div style={{ display: 'grid', gap: '1rem' }}>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      marginBottom: '0.5rem',
                      color: 'var(--admin-text-secondary)',
                    }}
                  >
                    Name
                  </label>
                  <input
                    type="text"
                    value={adminUser.name}
                    readOnly
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid var(--admin-border)',
                      borderRadius: '0.5rem',
                      backgroundColor: 'var(--admin-surface)',
                      color: 'var(--admin-text)',
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      marginBottom: '0.5rem',
                      color: 'var(--admin-text-secondary)',
                    }}
                  >
                    Email
                  </label>
                  <input
                    type="email"
                    value={adminUser.email}
                    readOnly
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid var(--admin-border)',
                      borderRadius: '0.5rem',
                      backgroundColor: 'var(--admin-surface)',
                      color: 'var(--admin-text)',
                    }}
                  />
                  {adminUser.emailVerified && (
                    <div
                      style={{
                        marginTop: '0.5rem',
                        fontSize: '0.75rem',
                        color: '#10b981',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                      }}
                    >
                      <Check size={14} /> Email verified
                    </div>
                  )}
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      marginBottom: '0.5rem',
                      color: 'var(--admin-text-secondary)',
                    }}
                  >
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={adminUser.phoneNumber}
                    readOnly
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid var(--admin-border)',
                      borderRadius: '0.5rem',
                      backgroundColor: 'var(--admin-surface)',
                      color: 'var(--admin-text)',
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      marginBottom: '0.5rem',
                      color: 'var(--admin-text-secondary)',
                    }}
                  >
                    Role
                  </label>
                  <input
                    type="text"
                    value={adminUser.role}
                    readOnly
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid var(--admin-border)',
                      borderRadius: '0.5rem',
                      backgroundColor: 'var(--admin-surface)',
                      color: 'var(--admin-text)',
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      marginBottom: '0.5rem',
                      color: 'var(--admin-text-secondary)',
                    }}
                  >
                    Account Created
                  </label>
                  <input
                    type="text"
                    value={new Date(adminUser.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                    readOnly
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid var(--admin-border)',
                      borderRadius: '0.5rem',
                      backgroundColor: 'var(--admin-surface)',
                      color: 'var(--admin-text)',
                    }}
                  />
                </div>
              </div>
              <div style={{ marginTop: '1.5rem', fontSize: '0.875rem', color: 'var(--admin-text-secondary)' }}>
                <p>Contact your system administrator to update profile information.</p>
              </div>
            </div>
          )}

          {section === 'security' && adminUser && (
            <div className="admin-card">
              <h2 style={{ marginBottom: '1.5rem' }}>Account Security</h2>
              <div style={{ display: 'grid', gap: '1.5rem' }}>
                <div
                  style={{
                    padding: '1rem',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    borderRadius: '0.5rem',
                  }}
                >
                  <div style={{ fontWeight: 600, color: '#065f46', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Check size={16} /> Account Status
                  </div>
                  <div style={{ fontSize: '0.875rem', color: '#047857' }}>Active and verified</div>
                </div>
                <div
                  style={{
                    padding: '1rem',
                    backgroundColor: adminUser.emailVerified
                      ? 'rgba(16, 185, 129, 0.1)'
                      : 'rgba(239, 68, 68, 0.1)',
                    border: adminUser.emailVerified
                      ? '1px solid rgba(16, 185, 129, 0.3)'
                      : '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: '0.5rem',
                  }}
                >
                  <div
                    style={{
                      fontWeight: 600,
                      color: adminUser.emailVerified ? '#065f46' : '#7f1d1d',
                      marginBottom: '0.5rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    {adminUser.emailVerified ? <Check size={16} /> : <AlertCircle size={16} />} Email Authentication
                  </div>
                  <div
                    style={{
                      fontSize: '0.875rem',
                      color: adminUser.emailVerified ? '#047857' : '#b91c1c',
                    }}
                  >
                    {adminUser.emailVerified ? 'Email verified' : 'Email pending verification'}
                  </div>
                </div>
                <div
                  style={{
                    padding: '1rem',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                    borderRadius: '0.5rem',
                  }}
                >
                  <div style={{ fontWeight: 600, color: '#1e40af', marginBottom: '0.5rem' }}>Security Recommendations</div>
                  <ul style={{ fontSize: '0.875rem', color: '#1e40af', marginLeft: '1.25rem' }}>
                    <li>Change your password regularly (every 90 days)</li>
                    <li>Use a strong, unique password with mixed characters</li>
                    <li>Log out of inactive sessions</li>
                    <li>Enable two-factor authentication when available</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {section === 'password' && (
            <div className="admin-card">
              <h2 style={{ marginBottom: '1.5rem' }}>Change Password</h2>
              <form
                onSubmit={handleSubmitPassword}
                style={{ display: 'grid', gap: '1rem', maxWidth: '400px' }}
              >
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      marginBottom: '0.5rem',
                      color: 'var(--admin-text-secondary)',
                    }}
                  >
                    Current Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="password"
                      name="current"
                      value={passwordForm.current}
                      onChange={handlePasswordChange}
                      required
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid var(--admin-border)',
                        borderRadius: '0.5rem',
                        color: 'var(--admin-text)',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      marginBottom: '0.5rem',
                      color: 'var(--admin-text-secondary)',
                    }}
                  >
                    New Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="new"
                      value={passwordForm.new}
                      onChange={handlePasswordChange}
                      required
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        paddingRight: '2.5rem',
                        border: '1px solid var(--admin-border)',
                        borderRadius: '0.5rem',
                        color: 'var(--admin-text)',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '0.75rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--admin-text-secondary)',
                      }}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <div style={{ marginTop: '0.5rem' }}>
                    {passwordForm.new && (
                      <div>
                        <div
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            marginBottom: '0.25rem',
                            color:
                              passwordValidation.strength === 'strong'
                                ? '#10b981'
                                : passwordValidation.strength === 'good'
                                  ? '#f59e0b'
                                  : '#ef4444',
                          }}
                        >
                          Password Strength: {passwordValidation.strength.toUpperCase()}
                        </div>
                        {passwordValidation.errors.length > 0 && (
                          <ul style={{ fontSize: '0.75rem', color: '#ef4444', marginLeft: '1.25rem' }}>
                            {passwordValidation.errors.map(error => (
                              <li key={error}>{error}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      marginBottom: '0.5rem',
                      color: 'var(--admin-text-secondary)',
                    }}
                  >
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    name="confirm"
                    value={passwordForm.confirm}
                    onChange={handlePasswordChange}
                    required
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border:
                        passwordForm.confirm && passwordForm.confirm !== passwordForm.new
                          ? '1px solid #ef4444'
                          : '1px solid var(--admin-border)',
                      borderRadius: '0.5rem',
                      color: 'var(--admin-text)',
                    }}
                  />
                  {passwordForm.confirm && passwordForm.confirm !== passwordForm.new && (
                    <div style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: '#ef4444' }}>
                      Passwords do not match
                    </div>
                  )}
                  {passwordForm.confirm && passwordForm.confirm === passwordForm.new && (
                    <div style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: '#10b981' }}>
                      Passwords match
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting || passwordValidation.errors.length > 0}
                  className="admin-btn admin-btn-primary"
                  style={{
                    marginTop: '1rem',
                    opacity: submitting || passwordValidation.errors.length > 0 ? 0.6 : 1,
                    cursor: submitting || passwordValidation.errors.length > 0 ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submitting ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </div>
          )}

          {section === 'notifications' && (
            <div className="admin-card">
              <h2 style={{ marginBottom: '1.5rem' }}>Notification Preferences</h2>
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {[
                  { key: 'bloodRequests' as const, label: 'New blood requests' },
                  { key: 'emergencyAlerts' as const, label: 'Emergency alerts' },
                  { key: 'memberRegistrations' as const, label: 'New member registrations' },
                  { key: 'supportTickets' as const, label: 'Support tickets' },
                  { key: 'donorResponses' as const, label: 'Donor responses' },
                  { key: 'systemNotifications' as const, label: 'System notifications' },
                ].map(({ key, label }) => (
                  <label
                    key={key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.75rem',
                      cursor: 'pointer',
                      borderRadius: '0.5rem',
                      backgroundColor: notifications[key] ? 'rgba(59, 130, 246, 0.05)' : 'transparent',
                      transition: 'background-color 0.2s',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={notifications[key]}
                      onChange={() => handleNotificationChange(key)}
                      style={{ cursor: 'pointer', width: '18px', height: '18px' }}
                    />
                    <span style={{ flex: 1 }}>{label}</span>
                  </label>
                ))}
              </div>
              <div style={{ marginTop: '1.5rem', fontSize: '0.875rem', color: 'var(--admin-text-secondary)' }}>
                <p>Changes are saved automatically.</p>
              </div>
            </div>
          )}

          {section === 'sessions' && (
            <div className="admin-card">
              <h2 style={{ marginBottom: '1.5rem' }}>Active Sessions</h2>
              {sessions.length > 0 ? (
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {sessions.map(session => (
                    <div
                      key={session.id}
                      style={{
                        padding: '1rem',
                        border: '1px solid var(--admin-border)',
                        borderRadius: '0.5rem',
                        backgroundColor: session.isCurrent ? 'rgba(59, 130, 246, 0.05)' : 'transparent',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                        <div>
                          <div style={{ fontWeight: 600, marginBottom: '0.5rem' }}>
                            {session.userAgent || 'Unknown Device'}
                            {session.isCurrent && (
                              <span
                                style={{
                                  marginLeft: '0.5rem',
                                  padding: '0.25rem 0.5rem',
                                  backgroundColor: '#3b82f6',
                                  color: 'white',
                                  borderRadius: '0.25rem',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                }}
                              >
                                Current
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.875rem', color: 'var(--admin-text-secondary)' }}>
                            IP: {session.ipAddress || 'Unknown'}
                          </div>
                          <div style={{ fontSize: '0.875rem', color: 'var(--admin-text-secondary)' }}>
                            Signed in:{' '}
                            {new Date(session.createdAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                          <div style={{ fontSize: '0.875rem', color: 'var(--admin-text-secondary)' }}>
                            Expires:{' '}
                            {new Date(session.expiresAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                        {!session.isCurrent && (
                          <button
                            onClick={() => handleLogoutSession(session.id)}
                            style={{
                              padding: '0.5rem 1rem',
                              backgroundColor: '#ef4444',
                              color: 'white',
                              border: 'none',
                              borderRadius: '0.5rem',
                              cursor: 'pointer',
                              fontSize: '0.875rem',
                              fontWeight: 600,
                              transition: 'background-color 0.2s',
                            }}
                            onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#dc2626')}
                            onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#ef4444')}
                          >
                            Logout
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-secondary)' }}>
                  <p>No active sessions found</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        @media (max-width: 768px) {
          .mobile-menu-btn {
            display: block !important;
          }
          .settings-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  )
}
