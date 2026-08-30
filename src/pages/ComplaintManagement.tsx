import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList, LayoutDashboard, BarChart3, Search, ArrowRight, Filter,
} from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { Spinner, EmptyState, CategoryBadge, PriorityBadge, StatusBadge } from '@/components/ui';
import { listComplaints } from '@/lib/api';
import { timeAgo, CATEGORIES, PRIORITIES, STATUSES } from '@/lib/utils';
import type { Complaint } from '@/lib/types';

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/admin/complaints', label: 'Complaints', icon: <ClipboardList className="h-4 w-4" /> },
  { to: '/admin/analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
];

export function ComplaintManagement() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [fCategory, setFCategory] = useState('');
  const [fPriority, setFPriority] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [fBlock, setFBlock] = useState('');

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

  // derive unique blocks from data
  const blocks = [...new Set(complaints.map((c) => c.hostel_block))].sort();

  const filtered = complaints.filter((c) => {
    if (fCategory && c.category !== fCategory) return false;
    if (fPriority && c.priority !== fPriority) return false;
    if (fStatus && c.status !== fStatus) return false;
    if (fBlock && c.hostel_block !== fBlock) return false;
    if (search) {
      const q = search.toLowerCase();
      const hay = `${c.title} ${c.description} ${c.student?.full_name ?? ''} ${c.student?.email ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const clearFilters = () => {
    setSearch(''); setFCategory(''); setFPriority(''); setFStatus(''); setFBlock('');
  };

  return (
    <AppLayout navItems={navItems} title="Complaint Management">
      {/* Filters */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9"
              placeholder="Search by title, description, or student..."
            />
          </div>
          <select value={fCategory} onChange={(e) => setFCategory(e.target.value)} className="input w-auto">
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={fPriority} onChange={(e) => setFPriority(e.target.value)} className="input w-auto">
            <option value="">All Priorities</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className="input w-auto">
            <option value="">All Statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={fBlock} onChange={(e) => setFBlock(e.target.value)} className="input w-auto">
            <option value="">All Blocks</option>
            {blocks.map((b) => <option key={b} value={b}>Block {b}</option>)}
          </select>
          {(search || fCategory || fPriority || fStatus || fBlock) && (
            <button onClick={clearFilters} className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
              <Filter className="h-3.5 w-3.5" /> Clear
            </button>
          )}
        </div>
        <p className="mt-3 text-sm text-slate-500">
          Showing <span className="font-semibold text-slate-700">{filtered.length}</span> of {complaints.length} complaints
        </p>
      </div>

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title={complaints.length === 0 ? 'No complaints yet' : 'No matching complaints'}
          message={complaints.length === 0 ? 'Student complaints will appear here once submitted.' : 'Try adjusting your filters.'}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {/* Table (desktop) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Complaint</th>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Priority</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Block</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.id} className="transition hover:bg-slate-50">
                    <td className="max-w-[220px] px-4 py-3">
                      <p className="truncate font-medium text-slate-800">{c.title}</p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">{c.description}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-700">{c.student?.full_name ?? '—'}</p>
                      <p className="text-xs text-slate-400">Room {c.room_no}</p>
                    </td>
                    <td className="px-4 py-3"><CategoryBadge category={c.category} /></td>
                    <td className="px-4 py-3"><PriorityBadge priority={c.priority} /></td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3 text-slate-600">{c.hostel_block}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{timeAgo(c.created_at)}</td>
                    <td className="px-4 py-3">
                      <Link to={`/admin/complaints/${c.id}`} className="flex items-center gap-1 text-blue-600 hover:underline">
                        View <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards (mobile) */}
          <div className="space-y-3 p-4 md:hidden">
            {filtered.map((c) => (
              <Link
                key={c.id}
                to={`/admin/complaints/${c.id}`}
                className="block rounded-xl border border-slate-200 p-4 transition hover:border-blue-300"
              >
                <p className="truncate font-medium text-slate-800">{c.title}</p>
                <p className="mt-0.5 text-xs text-slate-400">{c.student?.full_name} · Block {c.hostel_block}, Room {c.room_no}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <CategoryBadge category={c.category} />
                  <PriorityBadge priority={c.priority} />
                  <StatusBadge status={c.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
