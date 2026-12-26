export type UserRole = 'admin' | 'teacher' | 'parent';

export type ProgramCategory =
  | 'Quranic Learning'
  | 'Islamic Studies'
  | 'Specialised & 1-on-1';

export type TrialStatus =
  | 'pending'
  | 'scheduled'
  | 'completed'
  | 'enrolled'
  | 'cancelled';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface Program {
  id: string;
  slug: string;
  category: ProgramCategory;
  title: string;
  summary: string;
  highlights: string[];
  icon: string;
  is_active: boolean;
  sort_order: number;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  sort_order: number;
}

export interface Testimonial {
  id: string;
  parent_name: string;
  country: string;
  rating: number;
  comment: string;
  is_published: boolean;
  created_at?: string;
}

export interface TrialRequest {
  id: string;
  reference_code: string;
  parent_name: string;
  contact_info: string;
  student_name: string;
  student_age: number;
  program_id: string | null;
  program_title?: string;
  weekly_frequency: 3 | 4 | 5;
  preferred_days: string[];
  time_window: string;
  adhd_support_requested: boolean;
  notes: string | null;
  status: TrialStatus;
  assigned_teacher_id: string | null;
  created_at: string;
}

export interface Student {
  id: string;
  parent_id: string | null;
  teacher_id: string | null;
  full_name: string;
  age: number;
  program_id: string | null;
  program_title?: string;
  weekly_frequency: 3 | 4 | 5;
  preferred_days: string[];
  time_window: string;
  adhd_support_notes: string | null;
  enrollment_status: 'active' | 'paused' | 'completed' | 'withdrawn';
  created_at: string;
}

export interface AttendanceLog {
  id: string;
  student_id: string;
  teacher_id: string | null;
  class_date: string;
  status: AttendanceStatus;
  parent_notified: boolean;
  parent_notified_at: string | null;
  created_at: string;
}

export interface ProgressReport {
  id: string;
  student_id: string;
  teacher_id: string | null;
  week_start_date: string;
  current_focus: string;
  classes_completed: number;
  classes_scheduled: number;
  rating: number | null;
  teacher_note: string | null;
  created_at: string;
}
