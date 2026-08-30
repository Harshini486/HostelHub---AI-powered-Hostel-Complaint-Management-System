import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, FilePlus, AlertTriangle, ArrowRight, Search } from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { Spinner, EmptyState, StatusBadge, PriorityBadge, CategoryBadge } from '@/components/ui';
import { listComplaints } from '@/lib/api';
import { timeAgo, CATEGORIES, PRIORITIES, STATUSES } from '@/lib/utils';
import type { Complaint } from '@/lib/types';

const navItems = [
  { to: '/student/dashboard', label: 'Dashboard', icon: <Clock className="h-4 w-4" /> },
  { to: '/student/submit', label: 'Submit Complaint', icon: <FilePlus className="h-4 w-4" /> },
  { to: '/student/complaints', label: 'My Complaints', icon: <Clock className="h-4 w-4" /> },
];

export function MyComplaints() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await listComplaints();
        setComplaints(res.complaints);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = complaints.filter((c) => {
    if (filterStatus && c.status !== filterStatus) return false;
    if (filterCategory && c.category !== filterCategory) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!c.title.toLowerCase().includes(q) && !c.description.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <AppLayout navItems={navItems} title="My Complaints">
      {/* Filters */}
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9"
            placeholder="Search complaints..."
          />
        </div>
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="input w-auto">
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input w-auto">
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<AlertTriangle className="h-6 w-6" />}
          title={complaints.length === 0 ? 'No complaints yet' : 'No matching complaints'}
          message={complaints.length === 0 ? 'Submit your first complaint to see it here.' : 'Try adjusting your filters.'}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <Link
              key={c.id}
              to={`/student/complaints/${c.id}`}
              className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-300 hover:shadow-md"
            >
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-slate-800 group-hover:text-blue-600">{c.title}</h3>
                <p className="mt-1 line-clamp-1 text-sm text-slate-500">{c.description}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <CategoryBadge category={c.category} />
                  <PriorityBadge priority={c.priority} />
                  <StatusBadge status={c.status} />
                  <span className="text-xs text-slate-400">{timeAgo(c.created_at)}</span>
                </div>
              </div>
              <ArrowRight className="ml-3 h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-500" />
            </Link>
          ))}
        </div>
      )}
    </AppLayout>
  );
}

void PRIORITIES; // keep import used
