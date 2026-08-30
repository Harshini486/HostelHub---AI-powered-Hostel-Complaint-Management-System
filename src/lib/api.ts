import { EDGE_FUNCTION_URL, supabase } from './supabase';
import type {
  AnalyzeResult,
  Complaint,
  DashboardStats,
  HistoryEntry,
  RepeatedProblem,
  StudentProfile,
  StaffProfile,
} from './types';

async function callApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${EDGE_FUNCTION_URL}/${path}`, { ...options, headers });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json as T;
}

// ---------- Auth ----------
export async function registerStudent(data: {
  email: string;
  password: string;
  full_name: string;
  hostel_block: string;
  room_no: string;
}) {
  return callApi<{ message: string }>('auth/register-student', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}


export async function login(email: string, password: string, role: 'student' | 'admin') {
  return callApi<{ message: string; session: any; profile: StudentProfile | StaffProfile }>('auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password, role }),
  });
}

// ---------- Complaints ----------
export async function analyzeComplaint(title: string, description: string) {
  return callApi<AnalyzeResult>('analyze', {
    method: 'POST',
    body: JSON.stringify({ title, description }),
  });
}

export async function createComplaint(title: string, description: string) {
  return callApi<{ complaint: Complaint; duplicate: any }>('complaints', {
    method: 'POST',
    body: JSON.stringify({ title, description }),
  });
}

export async function listComplaints(filters?: {
  category?: string;
  priority?: string;
  status?: string;
  hostel_block?: string;
  search?: string;
}) {
  const params = new URLSearchParams();
  if (filters?.category) params.set('category', filters.category);
  if (filters?.priority) params.set('priority', filters.priority);
  if (filters?.status) params.set('status', filters.status);
  if (filters?.hostel_block) params.set('hostel_block', filters.hostel_block);
  if (filters?.search) params.set('search', filters.search);
  return callApi<{ complaints: Complaint[] }>(`complaints?${params.toString()}`);
}

export async function getComplaint(id: string) {
  return callApi<{ complaint: Complaint }>(`complaints/${id}`);
}

export async function getHistory(id: string) {
  return callApi<{ history: HistoryEntry[] }>(`complaints/${id}/history`);
}

export async function updateStatus(id: string, status: string, note?: string) {
  return callApi<{ history: HistoryEntry }>(`complaints/${id}/status`, {
    method: 'POST',
    body: JSON.stringify({ status, note }),
  });
}

// ---------- Dashboards ----------
export async function studentDashboard() {
  return callApi<DashboardStats>('student/dashboard');
}

export async function adminDashboard() {
  return callApi<DashboardStats>('admin/dashboard');
}

export async function adminAnalytics() {
  return callApi<{
    byCategory: Record<string, number>;
    byPriority: Record<string, number>;
    byStatus: Record<string, number>;
    byBlock: Record<string, number>;
    overTime: Record<string, number>;
    modelMetrics: Record<string, any>;
    bestModel: string;
  }>('admin/analytics');
}

export async function repeatedProblems() {
  return callApi<{ problems: RepeatedProblem[] }>('admin/repeated-problems');
}
