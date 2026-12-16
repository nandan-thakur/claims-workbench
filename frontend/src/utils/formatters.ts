import type { ClaimStatus } from '@/types/claims';

export function formatCurrency(amount: number, currency = 'USD'): string {
  const zeroDecimal = currency === 'JPY';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: zeroDecimal ? 0 : 2,
    maximumFractionDigits: zeroDecimal ? 0 : 2,
  }).format(amount);
}

export function formatSlaCountdown(slaDueAt: string, breached: boolean): string {
  const diffMs = new Date(slaDueAt).getTime() - Date.now();
  const absHours = Math.round(Math.abs(diffMs) / (1000 * 60 * 60));
  if (breached || diffMs < 0) {
    if (absHours >= 24) {
      return `Breached ${Math.round(absHours / 24)}d ago`;
    }
    return `Breached ${Math.max(1, absHours)}h ago`;
  }
  if (absHours >= 24) {
    return `${Math.round(absHours / 24)}d left`;
  }
  return `${Math.max(1, absHours)}h left`;
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const STATUS_LABELS: Record<ClaimStatus, string> = {
  FNOL_RECEIVED: 'FNOL Received',
  UNDER_REVIEW: 'Under Review',
  AWAITING_DOCUMENTS: 'Awaiting Docs',
  REPAIR_AUTHORIZED: 'Repair Authorized',
  IN_REPAIR: 'In Repair',
  SETTLEMENT_PENDING: 'Settlement Pending',
  SETTLED: 'Settled',
  CLOSED: 'Closed',
  REJECTED: 'Rejected',
};

export function formatStatusLabel(status: ClaimStatus): string {
  return STATUS_LABELS[status] ?? status;
}
