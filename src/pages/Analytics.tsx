import { useEffect, useState } from 'react';
import {
  BarChart3, LayoutDashboard, ClipboardList, PieChart as PieIcon,
  BarChart as BarIcon, TrendingUp, Cpu,
} from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  LineChart, Line,
} from 'recharts';
import { AppLayout } from '@/components/AppLayout';
import { Spinner, EmptyState } from '@/components/ui';
import { adminAnalytics } from '@/lib/api';
import { CATEGORY_COLORS, PRIORITY_COLORS, STATUS_COLORS } from '@/lib/utils';

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/admin/complaints', label: 'Complaints', icon: <ClipboardList className="h-4 w-4" /> },
  { to: '/admin/analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
];

interface AnalyticsData {
  byCategory: Record<string, number>;
  byPriority: Record<string, number>;
  byStatus: Record<string, number>;
  byBlock: Record<string, number>;
  overTime: Record<string, number>;
  modelMetrics: Record<string, { accuracy: number; precision: number; recall: number; f1: number }>;
  bestModel: string;
}

export function Analytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await adminAnalytics();
        setData(res);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <AppLayout navItems={navItems} title="Analytics">
        <Spinner />
      </AppLayout>
    );
  }

  if (!data) {
    return (
      <AppLayout navItems={navItems} title="Analytics">
        <EmptyState icon={<BarChart3 className="h-6 w-6" />} title="No analytics data" message="Analytics will appear once complaints are submitted." />
      </AppLayout>
    );
  }

  const categoryData = Object.entries(data.byCategory).map(([name, value]) => ({ name, value }));
  const priorityData = Object.entries(data.byPriority).map(([name, value]) => ({ name, value }));
  const statusData = Object.entries(data.byStatus).map(([name, value]) => ({ name, value }));
  const blockData = Object.entries(data.byBlock).map(([name, value]) => ({ name, value }));
  const timeData = Object.entries(data.overTime)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date: date.slice(5), count }));

  const total = Object.values(data.byCategory).reduce((a, b) => a + b, 0);

  return (
    <AppLayout navItems={navItems} title="Analytics">
      {total === 0 ? (
        <EmptyState icon={<BarChart3 className="h-6 w-6" />} title="No data yet" message="Submit complaints to see analytics charts here." />
      ) : (
        <div className="space-y-6">
          {/* Charts grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Category pie */}
            <ChartCard title="Complaints by Category" icon={<PieIcon className="h-5 w-5" />}>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    innerRadius={50}
                    paddingAngle={2}
                  >
                    {categoryData.map((entry) => (
                      <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] ?? '#94a3b8'} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Priority bar */}
            <ChartCard title="Complaints by Priority" icon={<BarIcon className="h-5 w-5" />}>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={priorityData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {priorityData.map((entry) => (
                      <Cell key={entry.name} fill={PRIORITY_COLORS[entry.name] ?? '#94a3b8'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Status pie */}
            <ChartCard title="Complaints by Status" icon={<PieIcon className="h-5 w-5" />}>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    innerRadius={50}
                    paddingAngle={2}
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name] ?? '#94a3b8'} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Hostel block bar */}
            <ChartCard title="Complaints by Hostel Block" icon={<BarIcon className="h-5 w-5" />}>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={blockData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }} />
                  <Bar dataKey="value" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Complaints over time */}
          <ChartCard title="Complaints Over Time" icon={<TrendingUp className="h-5 w-5" />}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={timeData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }} />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ fill: '#3b82f6', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Model comparison */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Cpu className="h-5 w-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-slate-800">ML Model Comparison</h3>
            </div>
            <p className="mb-4 text-sm text-slate-500">
              Best model: <span className="font-semibold text-blue-600">{data.bestModel}</span> — selected by highest F1-score on an 80/20 train-test split.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Model</th>
                    <th className="px-4 py-3 font-semibold">Accuracy</th>
                    <th className="px-4 py-3 font-semibold">Precision</th>
                    <th className="px-4 py-3 font-semibold">Recall</th>
                    <th className="px-4 py-3 font-semibold">F1-Score</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {Object.entries(data.modelMetrics).map(([name, m]) => (
                    <tr key={name} className={name === data.bestModel ? 'bg-blue-50' : ''}>
                      <td className="px-4 py-3 font-medium text-slate-800">{name}</td>
                      <td className="px-4 py-3 text-slate-600">{(m.accuracy * 100).toFixed(1)}%</td>
                      <td className="px-4 py-3 text-slate-600">{(m.precision * 100).toFixed(1)}%</td>
                      <td className="px-4 py-3 text-slate-600">{(m.recall * 100).toFixed(1)}%</td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{(m.f1 * 100).toFixed(1)}%</td>
                      <td className="px-4 py-3">
                        {name === data.bestModel ? (
                          <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">Best</span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

function ChartCard({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
          {icon}
        </div>
        <h3 className="text-base font-semibold text-slate-800">{title}</h3>
      </div>
      {children}
    </div>
  );
}
