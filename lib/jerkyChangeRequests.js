export const JERKY_CHANGE_REQUEST_STATUSES = ['received', 'in_progress', 'done', 'declined']

export const JERKY_CHANGE_REQUEST_STATUS_LABELS = {
  received: 'Received',
  in_progress: 'In progress',
  done: 'Done',
  declined: 'Declined',
}

export function jerkyChangeRequestStatusLabel(status) {
  return JERKY_CHANGE_REQUEST_STATUS_LABELS[status] || String(status || '')
}

export function isJerkyChangeRequestStatus(s) {
  return JERKY_CHANGE_REQUEST_STATUSES.includes(s)
}

export function jerkyChangeRequestStatusPillStyle(status) {
  switch (status) {
    case 'received':
      return { color: '#07142A', bg: '#94A2B8' }
    case 'in_progress':
      return { color: '#07142A', bg: '#E5B96A' }
    case 'done':
      return { color: '#07142A', bg: '#5FD39A' }
    case 'declined':
      return { color: '#07142A', bg: '#F0A08C' }
    default:
      return { color: '#F3F6FB', bg: '#1D3350' }
  }
}
