import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, GraduationCap, ShieldCheck, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import { login, registerStudent } from '@/lib/api';
import { setStoredProfile, useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

type Mode = 'login' | 'register';

export function StudentAuthPage({ mode }: { mode: Mode }) {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [hostelBlock, setHostelBlock] = useState('');
  const [roomNo, setRoomNo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isLogin = mode === 'login';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isLogin) {
        const res = await login(email, password, 'student');
        await supabase.auth.setSession(res.session);
        setStoredProfile('student', res.profile);
        refreshProfile();
        navigate('/student/dashboard');
      } else {
        await registerStudent({ email, password, full_name: fullName, hostel_block: hostelBlock, room_no: roomNo });
        // auto-login after register
        const res = await login(email, password, 'student');
        await supabase.auth.setSession(res.session);
        setStoredProfile('student', res.profile);
        refreshProfile();
        navigate('/student/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      icon={<GraduationCap className="h-6 w-6" />}
      subtitle="Smart hostel complaint management from report to resolution."
      mode={mode}
      role="student"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!isLogin && (
          <Field label="Full Name">
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="input"
              placeholder="John Doe"
            />
          </Field>
        )}
        <Field label="Email">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="input"
            placeholder="john@university.edu"
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="input"
            placeholder="••••••••"
          />
        </Field>
        {!isLogin && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Hostel Block">
              <input
                type="text"
                value={hostelBlock}
                onChange={(e) => setHostelBlock(e.target.value)}
                required
                className="input"
                placeholder="A"
              />
            </Field>
            <Field label="Room No.">
              <input
                type="text"
                value={roomNo}
                onChange={(e) => setRoomNo(e.target.value)}
                required
                className="input"
                placeholder="101"
              />
            </Field>
          </div>
        )}

        {error && <ErrorBanner message={error} />}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {isLogin ? 'Sign In' : 'Create Account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        {isLogin ? "Don't have an account? " : 'Already have an account? '}
        <Link
          to={isLogin ? '/student/register' : '/student/login'}
          className="font-semibold text-blue-600 hover:underline"
        >
          {isLogin ? 'Register here' : 'Sign in'}
        </Link>
      </p>
    </AuthShell>
  );
}

export function AdminAuthPage({ mode = 'login' }: { mode?: Mode }) {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await login(email, password, 'admin');
      await supabase.auth.setSession(res.session);
      setStoredProfile('admin', res.profile);
      refreshProfile();
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      icon={<ShieldCheck className="h-6 w-6" />}
      subtitle="Manage complaints, analytics, and resolutions."
      mode={mode}
      role="admin"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="input"
            placeholder="admin@hostel.edu"
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="input"
            placeholder="••••••••"
          />
        </Field>

        {error && <ErrorBanner message={error} />}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-900 disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign In
        </button>
      </form>
    </AuthShell>
  );
}

// ---------- Shared shell ----------
function AuthShell({
  icon,
  subtitle,
  mode,
  role,
  children,
}: {
  icon: ReactNode;
  subtitle: string;
  mode: Mode;
  role: 'student' | 'admin';
  children: ReactNode;
}) {
  const accent = role === 'student' ? 'blue' : 'slate';
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-50 to-blue-50/30 px-4 py-12">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2 text-slate-500 transition hover:text-slate-700">
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
              <Building2 className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-bold text-slate-800">HostelHub</h1>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>

          <div className="mb-6 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${accent === 'blue' ? 'bg-blue-100 text-blue-600' : 'bg-slate-200 text-slate-700'}`}>
              {icon}
            </div>
            <span className="text-sm font-semibold text-slate-700">
              {role === 'student' ? 'Student' : 'Admin'} {mode === 'login' ? 'Login' : 'Register'}
            </span>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      {children}
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
