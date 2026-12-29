import { z } from 'zod';

export const trialRequestSchema = z.object({
  parent_name: z.string().trim().min(2, 'Please enter parent or guardian name').max(120),
  phone_whatsapp: z
    .string()
    .trim()
    .min(7, 'Please enter a valid WhatsApp / phone number')
    .max(40),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .max(160),
  student_name: z.string().trim().min(2, 'Please enter student name').max(120),
  student_age: z.coerce
    .number()
    .int()
    .min(4, 'Student age must be at least 4')
    .max(80, 'Student age must be 80 or under'),
  program_id: z.string().trim().min(1, 'Please select a learning program'),
  weekly_frequency: z.union([z.literal(3), z.literal(4), z.literal(5)]),
  preferred_days: z
    .array(z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']))
    .min(1, 'Please select at least one preferred day'),
  time_window: z.string().trim().min(2, 'Please select a preferred time window').max(120),
  adhd_support_requested: z.boolean().default(false),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
});

export type TrialRequestInput = z.infer<typeof trialRequestSchema>;

export const parentAccountCreateSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required').max(120),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(60)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username can only contain letters, numbers, dots, underscores, or hyphens'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  email: z.string().trim().email('Valid email is required').max(160).optional().or(z.literal('')),
  phone_whatsapp: z.string().trim().max(40).optional().or(z.literal('')),
  student_name: z.string().trim().max(120).optional().or(z.literal('')),
});

export const attendanceUpdateSchema = z.object({
  student_id: z.string().uuid(),
  student_name: z.string().optional(),
  parent_email: z.string().email().optional().or(z.literal('')),
  class_date: z.string().min(8),
  status: z.enum(['present', 'absent', 'late', 'excused']),
});

export const progressReportSchema = z.object({
  student_id: z.string().uuid(),
  week_start_date: z.string().min(8),
  current_focus: z.string().trim().min(2).max(200),
  classes_completed: z.coerce.number().int().min(0).max(14),
  classes_scheduled: z.coerce.number().int().min(1).max(14),
  rating: z.coerce.number().min(1).max(5).optional(),
  teacher_note: z.string().trim().max(1000).optional(),
});

export const programInputSchema = z.object({
  title: z.string().trim().min(2).max(120),
  category: z.enum(['Quranic Learning', 'Islamic Studies', 'Specialised & 1-on-1']),
  summary: z.string().trim().min(10).max(600),
  highlights: z.array(z.string().trim().min(2)).min(1),
  icon: z.string().trim().default('BookOpen'),
  is_active: z.boolean().default(true),
});

export const testimonialInputSchema = z.object({
  parent_name: z.string().trim().min(2).max(100),
  country: z.string().trim().min(2).max(80),
  rating: z.coerce.number().min(1).max(5),
  comment: z.string().trim().min(10).max(800),
  is_published: z.boolean().default(true),
});
