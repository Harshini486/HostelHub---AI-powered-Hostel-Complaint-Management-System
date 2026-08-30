import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus, Clock, Loader2, CheckCircle2, AlertTriangle, FileText, ArrowRight } from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { StatCard, Spinner, EmptyState, StatusBadge, PriorityBadge, CategoryBadge } from '@/components/ui';
import { studentDashboard, listComplaints } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/utils';
import type { Complaint, DashboardStats } from '@/lib/types';

const navItems = [
  { to: '/student/dashboard', label: 'Dashboard', icon: <FileText className="h-4 w-4" /> },
  { to: '/student/submit', label: 'Submit Complaint', icon: <FilePlus className="h-4 w-4" /> },
  { to: '/student/complaints', label: 'My Complaints', icon: <Clock className="h-4 w-4" /> },
];

export function StudentDashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [s, c] = await Promise.all([studentDashboard(), listComplaints()]);
        setStats(s);
        setRecent(c.complaints.slice(0, 5));
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <AppLayout navItems={navItems} title="Dashboard">
        <Spinner />
      </AppLayout>
    );
  }

  return (
    <AppLayout navItems={navItems} title="Dashboard">
      <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50 px-5 py-4">
        <p className="text-sm text-blue-700">
          Welcome back, <span className="font-semibold">{profile?.full_name}</span>!{' '}
          {'hostel_block' in (profile ?? {}) && (
            <>You're in Block {(profile as any)?.hostel_block}, Room {(profile as any)?.room_no}.</>
          )}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Complaints" value={stats?.total ?? 0} icon={<FileText className="h-5 w-5" />} accent="blue" />
        <StatCard label="Pending" value={stats?.pending ?? 0} icon={<Clock className="h-5 w-5" />} accent="amber" />
        <StatCard label="In Progress" value={stats?.inProgress ?? 0} icon={<Loader2 className="h-5 w-5" />} accent="violet" />
        <StatCard label="Resolved" value={stats?.resolved ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} accent="emerald" />
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800">Recent Complaints</h2>
        <Link to="/student/submit" className="btn-primary">
          <FilePlus className="h-4 w-4" />
          New Complaint
        </Link>
      </div>

      <div className="mt-4">
        {recent.length === 0 ? (
          <EmptyState
            icon={<AlertTriangle className="h-6 w-6" />}
            title="No complaints yet"
            message="Submit your first complaint to get started."
          />
        ) : (
          <div className="space-y-3">
            {recent.map((c) => (
              <Link
                key={c.id}
                to={`/student/complaints/${c.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-300 hover:shadow-md"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-sm font-semibold text-slate-800">{c.title}</h3>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <CategoryBadge category={c.category} />
                    <PriorityBadge priority={c.priority} />
                    <StatusBadge status={c.status} />
                    <span className="text-xs text-slate-400">{timeAgo(c.created_at)}</span>
                  </div>
                </div>
                <ArrowRight className="ml-3 h-4 w-4 shrink-0 text-slate-400" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
