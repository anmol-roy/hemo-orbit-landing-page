type AuthEmail = {
  to: string
  subject: string
  actionUrl: string
  actionLabel: string
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })
}

export async function sendAuthEmail({ to, subject, actionUrl, actionLabel }: AuthEmail) {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM_EMAIL

  if (!apiKey || !from) {
    throw new Error('Email delivery is not configured. Add a verified sender domain and email provider before enabling auth emails.')
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      html: `<main style="font-family:Arial,sans-serif;color:#171717;line-height:1.6"><h1 style="font-size:22px">Hemo Orbit</h1><p>Use the secure link below to continue.</p><p><a href="${escapeHtml(actionUrl)}" style="display:inline-block;padding:12px 18px;background:#C62828;color:#fff;text-decoration:none;border-radius:8px">${escapeHtml(actionLabel)}</a></p><p>If you did not request this, you can ignore this email.</p></main>`,
    }),
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new Error('Email provider rejected the authentication message.')
  }
}
