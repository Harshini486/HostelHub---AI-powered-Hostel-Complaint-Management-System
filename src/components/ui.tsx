import type { ReactNode } from 'react';

export function Badge({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${className}`}
    >
      {children}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Medium: 'bg-amber-50 text-amber-700 border-amber-200',
    High: 'bg-orange-50 text-orange-700 border-orange-200',
    Critical: 'bg-red-50 text-red-700 border-red-200',
  };
  return <Badge className={styles[priority] ?? 'bg-gray-50 text-gray-700 border-gray-200'}>{priority}</Badge>;
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
    Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  return <Badge className={styles[status] ?? 'bg-gray-50 text-gray-700 border-gray-200'}>{status}</Badge>;
}

export function CategoryBadge({ category }: { category: string }) {
  const colors: Record<string, string> = {
    Electrical: 'bg-amber-50 text-amber-700 border-amber-200',
    Water: 'bg-blue-50 text-blue-700 border-blue-200',
    'Wi-Fi': 'bg-violet-50 text-violet-700 border-violet-200',
    Plumbing: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    Cleaning: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Food: 'bg-red-50 text-red-700 border-red-200',
    Maintenance: 'bg-orange-50 text-orange-700 border-orange-200',
    Security: 'bg-rose-50 text-rose-700 border-rose-200',
    Furniture: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Other: 'bg-gray-50 text-gray-700 border-gray-200',
  };
  return <Badge className={colors[category] ?? 'bg-gray-50 text-gray-700 border-gray-200'}>{category}</Badge>;
}

export function StatCard({
  label,
  value,
  icon,
  accent = 'blue',
}: {
  label: string;
  value: number | string;
  icon: ReactNode;
  accent?: 'blue' | 'amber' | 'emerald' | 'red' | 'violet' | 'cyan';
}) {
  const accents: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
    violet: 'bg-violet-50 text-violet-600',
    cyan: 'bg-cyan-50 text-cyan-600',
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${accents[accent]}`}>{icon}</div>
      </div>
      <p className="mt-3 text-3xl font-bold text-slate-800">{value}</p>
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  message,
}: {
  icon: ReactNode;
  title: string;
  message: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        {icon}
      </div>
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{message}</p>
    </div>
  );
}
