import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard, ClipboardList, BarChart3, FileText, Clock,
  Loader2, CheckCircle2, AlertTriangle, ArrowRight, TrendingUp,
} from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { StatCard, Spinner, EmptyState, CategoryBadge, PriorityBadge, StatusBadge } from '@/components/ui';
import { adminDashboard, listComplaints, repeatedProblems } from '@/lib/api';
import { timeAgo } from '@/lib/utils';
import type { Complaint, DashboardStats, RepeatedProblem } from '@/lib/types';

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/admin/complaints', label: 'Complaints', icon: <ClipboardList className="h-4 w-4" /> },
  { to: '/admin/analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
];

export function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<Complaint[]>([]);
  const [problems, setProblems] = useState<RepeatedProblem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [s, c, p] = await Promise.all([
          adminDashboard(),
          listComplaints(),
          repeatedProblems(),
        ]);
        setStats(s);
        setRecent(c.complaints.slice(0, 6));
        setProblems(p.problems);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <AppLayout navItems={navItems} title="Admin Dashboard">
        <Spinner />
      </AppLayout>
    );
  }

  return (
    <AppLayout navItems={navItems} title="Admin Dashboard">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total" value={stats?.total ?? 0} icon={<FileText className="h-5 w-5" />} accent="blue" />
        <StatCard label="Pending" value={stats?.pending ?? 0} icon={<Clock className="h-5 w-5" />} accent="amber" />
        <StatCard label="In Progress" value={stats?.inProgress ?? 0} icon={<Loader2 className="h-5 w-5" />} accent="violet" />
        <StatCard label="Resolved" value={stats?.resolved ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} accent="emerald" />
        <StatCard label="Critical" value={stats?.critical ?? 0} icon={<AlertTriangle className="h-5 w-5" />} accent="red" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Recent complaints */}
        <div className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">Recent Complaints</h2>
            <Link to="/admin/complaints" className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState icon={<ClipboardList className="h-6 w-6" />} title="No complaints yet" message="Student complaints will appear here." />
          ) : (
            <div className="space-y-3">
              {recent.map((c) => (
                <Link
                  key={c.id}
                  to={`/admin/complaints/${c.id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-300 hover:shadow-md"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-slate-800">{c.title}</h3>
                    {c.student && (
                      <p className="mt-0.5 text-xs text-slate-400">
                        {c.student.full_name} · Block {c.student.hostel_block}, Room {c.student.room_no}
                      </p>
                    )}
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

        {/* Most repeated problems */}
        <div>
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-slate-800">Most Repeated Problems</h2>
          </div>
          {problems.length === 0 ? (
            <EmptyState icon={<TrendingUp className="h-6 w-6" />} title="No data yet" message="Repeated problems will appear as complaints accumulate." />
          ) : (
            <div className="space-y-2">
              {problems.map((p, i) => (
                <div key={p.category} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold ${
                      i === 0 ? 'bg-red-50 text-red-600' : i === 1 ? 'bg-orange-50 text-orange-600' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {i + 1}
                    </div>
                    <div>
                      <CategoryBadge category={p.category} />
                      <p className="mt-1 text-xs text-slate-400">Top priority: {p.top_priority}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-slate-800">{p.complaint_count}</p>
                    <p className="text-xs text-slate-400">complaints</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
