import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Clock, CheckCircle2, Loader2, Building, Tag, Flag,
  Copy, User, MapPin, Sparkles,
} from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import {
  Spinner, CategoryBadge, PriorityBadge, StatusBadge, EmptyState,
} from '@/components/ui';
import { getComplaint, getHistory, updateStatus } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, STATUSES } from '@/lib/utils';
import type { Complaint, HistoryEntry } from '@/lib/types';

export function ComplaintDetail({ role }: { role: 'student' | 'admin' }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [newStatus, setNewStatus] = useState('');
  const [note, setNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  const navItems = role === 'student'
    ? [
        { to: '/student/dashboard', label: 'Dashboard', icon: <Clock className="h-4 w-4" /> },
        { to: '/student/submit', label: 'Submit Complaint', icon: <Clock className="h-4 w-4" /> },
        { to: '/student/complaints', label: 'My Complaints', icon: <Clock className="h-4 w-4" /> },
      ]
    : [
        { to: '/admin/dashboard', label: 'Dashboard', icon: <Clock className="h-4 w-4" /> },
        { to: '/admin/complaints', label: 'Complaints', icon: <Clock className="h-4 w-4" /> },
        { to: '/admin/analytics', label: 'Analytics', icon: <Clock className="h-4 w-4" /> },
      ];

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const [c, h] = await Promise.all([getComplaint(id), getHistory(id)]);
        setComplaint(c.complaint);
        setHistory(h.history);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load complaint');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleUpdate = async () => {
    if (!id || !newStatus) return;
    setUpdating(true);
    setError('');
    try {
      await updateStatus(id, newStatus, note || undefined);
      const [c, h] = await Promise.all([getComplaint(id), getHistory(id)]);
      setComplaint(c.complaint);
      setHistory(h.history);
      setNewStatus('');
      setNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <AppLayout navItems={navItems} title="Complaint Details">
        <Spinner />
      </AppLayout>
    );
  }

  if (!complaint) {
    return (
      <AppLayout navItems={navItems} title="Complaint Details">
        <EmptyState icon={<Clock className="h-6 w-6" />} title="Complaint not found" message="This complaint may have been removed." />
      </AppLayout>
    );
  }

  return (
    <AppLayout navItems={navItems} title="Complaint Details">
      <button
        onClick={() => navigate(role === 'student' ? '/student/complaints' : '/admin/complaints')}
        className="mb-4 flex items-center gap-2 text-sm text-slate-500 transition hover:text-slate-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to complaints
      </button>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-800">{complaint.title}</h2>
              <div className="flex flex-wrap gap-2">
                <CategoryBadge category={complaint.category} />
                <PriorityBadge priority={complaint.priority} />
                <StatusBadge status={complaint.status} />
              </div>
            </div>

            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{complaint.description}</p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <DetailItem icon={<Tag className="h-4 w-4" />} label="Category" value={complaint.category} />
              <DetailItem icon={<Flag className="h-4 w-4" />} label="Priority" value={complaint.priority} />
              <DetailItem icon={<Building className="h-4 w-4" />} label="Department" value={complaint.department} />
              <DetailItem icon={<MapPin className="h-4 w-4" />} label="Location" value={`Block ${complaint.hostel_block}, Room ${complaint.room_no}`} />
              {role === 'admin' && complaint.student && (
                <DetailItem icon={<User className="h-4 w-4" />} label="Student" value={`${complaint.student.full_name} (${complaint.student.email})`} />
              )}
              <DetailItem icon={<Clock className="h-4 w-4" />} label="Submitted" value={formatDate(complaint.created_at)} />
            </div>

            {complaint.ai_summary && (
              <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50/50 p-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  <p className="text-xs font-semibold text-blue-700">AI Analysis Summary</p>
                </div>
                <p className="mt-1.5 text-sm text-slate-700">{complaint.ai_summary}</p>
              </div>
            )}

            {complaint.duplicate_of_id && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-center gap-2">
                  <Copy className="h-4 w-4 text-amber-600" />
                  <p className="text-xs font-semibold text-amber-700">Duplicate Detected</p>
                </div>
                <p className="mt-1.5 text-sm text-amber-800">
                  This complaint is {Math.round(complaint.similarity_score * 100)}% similar to an existing complaint. It was still saved and will be tracked independently.
                </p>
              </div>
            )}
          </div>

          {/* Status timeline */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold text-slate-800">Status Timeline</h3>
            {history.length === 0 ? (
              <p className="text-sm text-slate-500">No status updates yet.</p>
            ) : (
              <div className="relative space-y-5 pl-6">
                <div className="absolute bottom-2 left-[7px] top-2 w-px bg-slate-200" />
                {history.map((h, i) => (
                  <div key={h.id} className="relative">
                    <div className={`absolute -left-6 top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 ${
                      i === history.length - 1
                        ? h.to_status === 'Resolved' ? 'border-emerald-500 bg-emerald-500' : 'border-blue-500 bg-blue-500'
                        : 'border-slate-300 bg-white'
                    }`} />
                    <div className="flex flex-wrap items-center gap-2">
                      {h.from_status && <StatusBadge status={h.from_status} />}
                      <ArrowLeft className="h-3 w-3 rotate-180 text-slate-400" />
                      <StatusBadge status={h.to_status} />
                    </div>
                    {h.note && <p className="mt-1 text-sm text-slate-600">{h.note}</p>}
                    <p className="mt-1 text-xs text-slate-400">{formatDate(h.created_at)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Admin status update panel */}
        {role === 'admin' && (
          <div className="lg:col-span-1">
            <div className="sticky top-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-lg font-semibold text-slate-800">Update Status</h3>
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">New Status</label>
                  <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="input">
                    <option value="">Select status...</option>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Note (optional)</label>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="input min-h-[80px] resize-y"
                    placeholder="Add a note about this status change..."
                  />
                </div>
                <button onClick={handleUpdate} disabled={!newStatus || updating} className="btn-primary w-full">
                  {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Update Status
                </button>
              </div>
              <div className="mt-4 rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Updating as <span className="font-semibold">{profile?.full_name}</span></p>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function DetailItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
        {icon}
      </div>
      <div>
        <p className="text-xs text-slate-400">{label}</p>
        <p className="text-sm font-medium text-slate-700">{value}</p>
      </div>
    </div>
  );
}
