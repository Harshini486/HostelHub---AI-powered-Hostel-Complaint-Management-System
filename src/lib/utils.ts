import type { Priority, Status } from './types';

export const CATEGORIES = [
  'Electrical', 'Water', 'Wi-Fi', 'Plumbing', 'Cleaning',
  'Food', 'Maintenance', 'Security', 'Furniture', 'Other',
] as const;

export const PRIORITIES: Priority[] = ['Low', 'Medium', 'High', 'Critical'];
export const STATUSES: Status[] = ['Pending', 'In Progress', 'Resolved'];

export const CATEGORY_COLORS: Record<string, string> = {
  Electrical: '#f59e0b',
  Water: '#3b82f6',
  'Wi-Fi': '#8b5cf6',
  Plumbing: '#06b6d4',
  Cleaning: '#10b981',
  Food: '#ef4444',
  Maintenance: '#f97316',
  Security: '#dc2626',
  Furniture: '#a78bfa',
  Other: '#6b7280',
};

export const PRIORITY_COLORS: Record<string, string> = {
  Low: '#10b981',
  Medium: '#f59e0b',
  High: '#f97316',
  Critical: '#dc2626',
};

export const STATUS_COLORS: Record<string, string> = {
  Pending: '#f59e0b',
  'In Progress': '#3b82f6',
  Resolved: '#10b981',
};

export function priorityBadgeClass(priority: string): string {
  switch (priority) {
    case 'Low': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    case 'Medium': return 'bg-amber-100 text-amber-700 border-amber-200';
    case 'High': return 'bg-orange-100 text-orange-700 border-orange-200';
    case 'Critical': return 'bg-red-100 text-red-700 border-red-200';
    default: return 'bg-gray-100 text-gray-700 border-gray-200';
  }
}

export function statusBadgeClass(status: string): string {
  switch (status) {
    case 'Pending': return 'bg-amber-100 text-amber-700 border-amber-200';
    case 'In Progress': return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'Resolved': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    default: return 'bg-gray-100 text-gray-700 border-gray-200';
  }
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}
