export function formatMoney(currency: string, amount: number | string) {
  return `${currency} ${Number(amount).toFixed(2)}`;
}

export function formatStatus(value: string) {
  return value.replaceAll('_', ' ');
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
