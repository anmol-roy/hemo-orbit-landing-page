/**
 * Emergency request utilities (not server actions)
 */

/**
 * Calculate time remaining for a request based on urgency
 */
export function getTimeRemaining(urgency: string, createdAt: Date): string {
  const now = new Date()
  const msElapsed = now.getTime() - createdAt.getTime()
  const hoursElapsed = msElapsed / (1000 * 60 * 60)

  const limits: Record<string, number> = {
    CRITICAL: 2,
    URGENT: 8,
    NORMAL: 24,
  }

  const limit = limits[urgency] || 24
  const hoursRemaining = Math.max(0, limit - hoursElapsed)

  if (hoursRemaining === 0) return 'Expired'
  if (hoursRemaining < 1) return `${Math.round(hoursRemaining * 60)}m remaining`
  return `${Math.round(hoursRemaining)}h remaining`
}

/**
 * Get urgency color class
 */
export function getUrgencyClass(urgency: string): string {
  switch (urgency) {
    case 'CRITICAL':
      return 'status-red'
    case 'URGENT':
      return 'status-orange'
    case 'NORMAL':
      return 'status-green'
    default:
      return 'status-neutral'
  }
}

/**
 * Get urgency label
 */
export function getUrgencyLabel(urgency: string): string {
  switch (urgency) {
    case 'CRITICAL':
      return 'Critical'
    case 'URGENT':
      return 'Urgent'
    case 'NORMAL':
      return 'Normal'
    default:
      return 'Unknown'
  }
}
