export function PlaceholderPage({ title, description }: { title: string; description: string }) {
  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      <div
        style={{
          padding: '2rem',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderRadius: '0.5rem',
          borderLeft: '4px solid #3b82f6',
          margin: '2rem 0',
        }}
      >
        <h3 style={{ marginBottom: '0.5rem', color: '#1e40af', fontWeight: 600 }}>Coming Soon</h3>
        <p style={{ color: '#1e40af', fontSize: '0.875rem', marginBottom: '1rem' }}>
          This feature is under development. Database tables are being created.
        </p>
        <p style={{ color: '#1e40af', fontSize: '0.75rem' }}>
          For now, you can use the admin dashboard to manage members, blood requests, and donations.
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '1rem',
        }}
      >
        <a href="/admin" className="admin-btn admin-btn-secondary" style={{ justifyContent: 'center' }}>
          Back to Dashboard
        </a>
        <a href="/admin/members" className="admin-btn admin-btn-secondary" style={{ justifyContent: 'center' }}>
          View Members
        </a>
        <a href="/admin/requests" className="admin-btn admin-btn-secondary" style={{ justifyContent: 'center' }}>
          View Requests
        </a>
      </div>
    </div>
  )
}
