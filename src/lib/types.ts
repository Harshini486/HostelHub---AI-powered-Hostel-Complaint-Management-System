export type Category =
  | 'Electrical' | 'Water' | 'Wi-Fi' | 'Plumbing' | 'Cleaning'
  | 'Food' | 'Maintenance' | 'Security' | 'Furniture' | 'Other';

export type Priority = 'Low' | 'Medium' | 'High' | 'Critical';
export type Status = 'Pending' | 'In Progress' | 'Resolved';

export interface StudentProfile {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  hostel_block: string;
  room_no: string;
  created_at: string;
}

export interface StaffProfile {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  role: string;
  created_at: string;
}

export interface Complaint {
  id: string;
  student_id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  department: string;
  status: string;
  hostel_block: string;
  room_no: string;
  duplicate_of_id: string | null;
  similarity_score: number;
  ai_summary: string | null;
  created_at: string;
  updated_at: string;
  student?: {
    full_name: string;
    email: string;
    hostel_block: string;
    room_no: string;
  } | null;
}

export interface HistoryEntry {
  id: string;
  complaint_id: string;
  from_status: string | null;
  to_status: string;
  note: string | null;
  changed_by: string | null;
  created_at: string;
}

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface AnalyzeResult {
  title: string;
  description: string;
  category: string;
  priority: string;
  department: string;
  bestModel: string;
  modelMetrics: Record<string, ModelMetrics>;
  duplicate: {
    isDuplicate: boolean;
    similarityScore: number;
    duplicateOfId: string | null;
    matchTitle: string | null;
  };
  aiSummary: string;
}

export interface DashboardStats {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
  critical?: number;
}

export interface RepeatedProblem {
  category: string;
  complaint_count: number;
  top_priority: string;
}
