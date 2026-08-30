import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FilePlus, Loader2, Sparkles, AlertCircle, CheckCircle2, Copy,
  Tag, Flag, Building, ArrowRight,
} from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { CategoryBadge, PriorityBadge } from '@/components/ui';
import { analyzeComplaint, createComplaint } from '@/lib/api';
import type { AnalyzeResult } from '@/lib/types';

const navItems = [
  { to: '/student/dashboard', label: 'Dashboard', icon: <FilePlus className="h-4 w-4" /> },
  { to: '/student/submit', label: 'Submit Complaint', icon: <FilePlus className="h-4 w-4" /> },
  { to: '/student/complaints', label: 'My Complaints', icon: <FilePlus className="h-4 w-4" /> },
];

export function SubmitComplaint() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [analysis, setAnalysis] = useState<AnalyzeResult | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleAnalyze = async () => {
    if (!title.trim() || !description.trim()) {
      setError('Please enter both a title and description.');
      return;
    }
    setError('');
    setAnalysis(null);
    setAnalyzing(true);
    try {
      const res = await analyzeComplaint(title, description);
      setAnalysis(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await createComplaint(title, description);
      setSuccess('Complaint submitted successfully!');
      setTimeout(() => navigate('/student/complaints'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit complaint');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout navItems={navItems} title="Submit Complaint">
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Form */}
        <div className="lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-slate-800">Describe Your Issue</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input"
                  placeholder="e.g. Tube light not working in room"
                  maxLength={120}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input min-h-[140px] resize-y"
                  placeholder="Describe the issue in detail. The more detail you provide, the better the AI can categorize it."
                  maxLength={2000}
                />
                <p className="mt-1 text-right text-xs text-slate-400">{description.length}/2000</p>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleAnalyze}
                  disabled={analyzing}
                  className="btn-secondary"
                >
                  {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  Analyze with AI
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || !title.trim() || !description.trim()}
                  className="btn-primary"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <FilePlus className="h-4 w-4" />}
                  Submit Complaint
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* AI Analysis panel */}
        <div className="lg:col-span-2">
          <div className="sticky top-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Sparkles className="h-4 w-4" />
              </div>
              <h2 className="text-lg font-semibold text-slate-800">AI Analysis</h2>
            </div>

            {!analysis && !analyzing && (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <Sparkles className="h-6 w-6" />
                </div>
                <p className="text-sm text-slate-500">
                  Click "Analyze with AI" to see the predicted category, priority, department, and duplicate check before saving.
                </p>
              </div>
            )}

            {analyzing && (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                <p className="mt-3 text-sm text-slate-500">Analyzing your complaint...</p>
              </div>
            )}

            {analysis && (
              <div className="space-y-4">
                <AnalysisRow icon={<Tag className="h-4 w-4" />} label="Category">
                  <CategoryBadge category={analysis.category} />
                </AnalysisRow>
                <AnalysisRow icon={<Flag className="h-4 w-4" />} label="Priority">
                  <PriorityBadge priority={analysis.priority} />
                </AnalysisRow>
                <AnalysisRow icon={<Building className="h-4 w-4" />} label="Department">
                  <span className="text-sm font-medium text-slate-700">{analysis.department}</span>
                </AnalysisRow>

                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">AI Summary</p>
                  <p className="mt-1 text-sm text-slate-700">{analysis.aiSummary}</p>
                </div>

                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="flex items-center gap-2">
                    <Copy className="h-4 w-4 text-slate-500" />
                    <p className="text-xs font-medium text-slate-500">Duplicate Check</p>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700">
                    {analysis.duplicate.isDuplicate ? (
                      <>
                        <span className="font-semibold text-amber-600">Similar complaint found.</span>{' '}
                        Similarity: {Math.round(analysis.duplicate.similarityScore * 100)}%. Your complaint will still be saved.
                      </>
                    ) : (
                      <>
                        <span className="font-semibold text-emerald-600">No duplicates found.</span>{' '}
                        {analysis.duplicate.similarityScore > 0
                          ? `Highest similarity: ${Math.round(analysis.duplicate.similarityScore * 100)}% (below threshold).`
                          : 'This appears to be a new issue.'}
                      </>
                    )}
                  </p>
                </div>

                <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3">
                  <p className="text-xs font-medium text-blue-600">Best Model: {analysis.bestModel}</p>
                  <div className="mt-2 space-y-1">
                    {Object.entries(analysis.modelMetrics).map(([name, m]) => (
                      <div key={name} className="flex items-center justify-between text-xs">
                        <span className="text-slate-600">{name}</span>
                        <span className="font-mono text-slate-500">
                          F1: {(m.f1 * 100).toFixed(1)}% · Acc: {(m.accuracy * 100).toFixed(1)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <button onClick={handleSave} disabled={saving} className="btn-primary w-full">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                  Save Complaint
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function AnalysisRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        {icon}
        {label}
      </div>
      {children}
    </div>
  );
}
