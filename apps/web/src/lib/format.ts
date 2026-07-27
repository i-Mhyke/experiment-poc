export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

export function formatConfidence(value: number): string {
  return `${value}% confidence`
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'ready':
      return 'Published'
    case 'needs_review':
      return 'Needs review'
    case 'rejected':
      return 'Rejected'
    default:
      return status
  }
}
