export function formatMoney(currency: string, amount: number | string) {
  return `${currency} ${Number(amount).toFixed(2)}`;
}

export function formatStatus(value: string) {
  const labels: Record<string, string> = {
    received: 'Submitted',
    under_review: 'Under Review',
    information_required: 'Additional Information Required',
    shortlisted: 'Shortlisted',
    approved: 'Approved',
    not_selected: 'Rejected',
    unpaid: 'Unpaid',
    pending: 'Pending',
    initiated: 'Pending',
    awaiting_proof: 'Awaiting Bank Transfer Verification',
    awaiting_verification: 'Awaiting Bank Transfer Verification',
    verified: 'Paid',
    paid: 'Paid',
    failed: 'Failed',
    rejected: 'Rejected',
    refunded: 'Refunded',
    in_progress: 'In progress',
    new: 'New',
    read: 'Read',
    replied: 'Replied',
    resolved: 'Resolved',
  };
  return labels[value] || value.replaceAll('_', ' ');
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
