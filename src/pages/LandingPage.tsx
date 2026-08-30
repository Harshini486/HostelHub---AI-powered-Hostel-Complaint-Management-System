import { Link } from 'react-router-dom';
import {
  Building2, GraduationCap, ShieldCheck, Zap, Search, BarChart3,
  ArrowRight, CheckCircle2, AlertTriangle, Clock, Layers,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';

export function LandingPage() {
  const { session, role } = useAuth();

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-slate-800">HostelHub</span>
          </div>
          <div className="flex items-center gap-3">
            {session ? (
              <Link
                to={role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/student/login"
                  className="hidden rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 sm:block"
                >
                  Student Login
                </Link>
                <Link
                  to="/admin/login"
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Admin Login
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-50 via-white to-white" />
        <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-blue-100/40 blur-3xl" />
        <div className="absolute -left-40 top-40 h-80 w-80 rounded-full bg-cyan-100/40 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 text-center md:px-8 md:py-24">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/30">
            <Building2 className="h-8 w-8" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-800 md:text-6xl">
            HostelHub
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600 md:text-xl">
            Smart hostel complaint management from report to resolution.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to="/student/login"
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 sm:w-auto"
            >
              <GraduationCap className="h-5 w-5" />
              Student Login
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
            <Link
              to="/admin/login"
              className="group flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-8 py-4 text-base font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 sm:w-auto"
            >
              <ShieldCheck className="h-5 w-5" />
              Admin Login
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
          </div>

          <p className="mt-6 text-sm text-slate-400">
            AI-powered classification, priority assignment & duplicate detection
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-16 md:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <FeatureCard
            icon={<Zap className="h-6 w-6" />}
            title="AI-Powered Classification"
            description="Every complaint is analyzed with TF-IDF and machine learning to automatically categorize it into one of 10 categories."
            accent="blue"
          />
          <FeatureCard
            icon={<AlertTriangle className="h-6 w-6" />}
            title="Smart Priority & Routing"
            description="Transparent rules assign Low, Medium, High, or Critical priority and route complaints to the right department."
            accent="amber"
          />
          <FeatureCard
            icon={<Search className="h-6 w-6" />}
            title="Duplicate Detection"
            description="TF-IDF cosine similarity identifies repeated complaints and shows a similarity score — without rejecting the report."
            accent="violet"
          />
          <FeatureCard
            icon={<Clock className="h-6 w-6" />}
            title="Status Tracking"
            description="Students track complaints from Pending to In Progress to Resolved with a full history timeline."
            accent="cyan"
          />
          <FeatureCard
            icon={<BarChart3 className="h-6 w-6" />}
            title="Admin Analytics"
            description="Real dashboards with charts for category, priority, status, hostel block, and complaints over time."
            accent="emerald"
          />
          <FeatureCard
            icon={<Layers className="h-6 w-6" />}
            title="Most Repeated Problems"
            description="Identify recurring issues across the hostel using real database aggregation — not mock data."
            accent="red"
          />
        </div>
      </section>

      {/* How it works */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <h2 className="text-center text-3xl font-bold text-slate-800">How It Works</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-4">
            <Step number="1" title="Register & Login" description="Students create an account with their hostel block and room number." />
            <Step number="2" title="Submit Complaint" description="Describe the issue. AI analyzes it instantly before saving." />
            <Step number="3" title="AI Analysis" description="Category, priority, department, and duplicate detection — all automatic." />
            <Step number="4" title="Track & Resolve" description="Admins manage complaints. Students see updates in real time." />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 md:px-8">
        <div className="rounded-2xl bg-blue-600 px-8 py-12 text-center text-white shadow-xl">
          <h2 className="text-3xl font-bold">Ready to get started?</h2>
          <p className="mt-3 text-blue-100">Join HostelHub and transform how your hostel handles complaints.</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to="/student/login"
              className="rounded-xl bg-white px-8 py-3.5 text-base font-semibold text-blue-600 transition hover:bg-blue-50"
            >
              Student Login
            </Link>
            <Link
              to="/admin/login"
              className="rounded-xl border border-blue-300 px-8 py-3.5 text-base font-semibold text-white transition hover:bg-blue-500"
            >
              Admin Login
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 md:px-8">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-blue-600" />
            <span className="text-sm font-semibold text-slate-700">HostelHub</span>
          </div>
          <p className="text-sm text-slate-400">AI-Powered Hostel Complaint Management</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon, title, description, accent,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  accent: 'blue' | 'amber' | 'violet' | 'cyan' | 'emerald' | 'red';
}) {
  const accents: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    violet: 'bg-violet-50 text-violet-600',
    cyan: 'bg-cyan-50 text-cyan-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md">
      <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${accents[accent]}`}>
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
    </div>
  );
}

function Step({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <div className="text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-lg font-bold text-white">
        {number}
      </div>
      <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
    </div>
  );
}

// Keep CheckCircle2 import used to avoid unused warnings in some lint configs
void CheckCircle2;
