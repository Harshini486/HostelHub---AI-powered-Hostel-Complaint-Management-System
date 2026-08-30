import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { StudentProfile, StaffProfile } from '@/lib/types';

type Role = 'student' | 'admin' | null;

interface AuthState {
  session: Session | null;
  role: Role;
  profile: StudentProfile | StaffProfile | null;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const PROFILE_KEY = 'hostelhub_profile';
const ROLE_KEY = 'hostelhub_role';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    session: null,
    role: null,
    profile: null,
    loading: true,
  });

  useEffect(() => {
    let mounted = true;

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;

      const session = data.session;
      const storedRole = (localStorage.getItem(ROLE_KEY) as Role) ?? null;
      const storedProfile = localStorage.getItem(PROFILE_KEY);
      const profile = storedProfile ? JSON.parse(storedProfile) : null;

      setState({ session, role: storedRole, profile, loading: false });
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        if (!session) {
          localStorage.removeItem(PROFILE_KEY);
          localStorage.removeItem(ROLE_KEY);
          setState({ session: null, role: null, profile: null, loading: false });
          return;
        }
        const storedRole = (localStorage.getItem(ROLE_KEY) as Role) ?? null;
        const storedProfile = localStorage.getItem(PROFILE_KEY);
        const profile = storedProfile ? JSON.parse(storedProfile) : null;
        setState({ session, role: storedRole, profile, loading: false });
      })();
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem(ROLE_KEY);
    setState({ session: null, role: null, profile: null, loading: false });
  };

  const refreshProfile = async () => {
    const storedProfile = localStorage.getItem(PROFILE_KEY);
    if (storedProfile) {
      setState((s) => ({ ...s, profile: JSON.parse(storedProfile) }));
    }
  };

  return (
    <AuthContext.Provider value={{ ...state, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function setStoredProfile(role: Role, profile: StudentProfile | StaffProfile) {
  localStorage.setItem(ROLE_KEY, role ?? '');
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
