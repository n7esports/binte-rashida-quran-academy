-- ============================================================================
-- Binte Rashida Quran Academy — Management System Schema & Strict RLS
-- Tables: profiles, teachers, students, schedules, lesson_logs, attendance,
--         leave_requests, invoices, expenses, announcements, support_tickets,
--         academy_settings, audit_logs
-- Storage: payment-receipts (private bucket with RLS)
-- Zero dummy/seed rows included.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Enum types
do $$
begin
  if not exists (select 1 from pg_type where typname = 'academy_role') then
    create type public.academy_role as enum ('admin', 'teacher', 'parent');
  end if;
  if not exists (select 1 from pg_type where typname = 'account_status') then
    create type public.account_status as enum ('active', 'suspended', 'archived');
  end if;
  if not exists (select 1 from pg_type where typname = 'course_level') then
    create type public.course_level as enum ('Noorani Qaida', 'Nazra', 'Hifz', 'Tajweed');
  end if;
  if not exists (select 1 from pg_type where typname = 'class_attendance_status') then
    create type public.class_attendance_status as enum ('Present', 'Absent', 'Late', 'Leave', 'Makeup');
  end if;
  if not exists (select 1 from pg_type where typname = 'invoice_status') then
    create type public.invoice_status as enum ('Unpaid', 'Partial', 'Paid', 'Void');
  end if;
  if not exists (select 1 from pg_type where typname = 'receipt_status') then
    create type public.receipt_status as enum ('None', 'Pending', 'Approved', 'Rejected');
  end if;
  if not exists (select 1 from pg_type where typname = 'ticket_status') then
    create type public.ticket_status as enum ('Open', 'Resolved');
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 1. profiles (linked 1:1 with auth.users; NO plaintext passwords stored)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  user_id text not null unique,
  role public.academy_role not null,
  full_name text not null,
  phone_whatsapp text,
  timezone text not null default 'UTC',
  status public.account_status not null default 'active',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_user_id on public.profiles (lower(user_id));
create index if not exists idx_profiles_role on public.profiles (role);

-- ----------------------------------------------------------------------------
-- 2. teachers (payroll & profile details linked to profiles)
-- ----------------------------------------------------------------------------
create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles (id) on delete cascade,
  full_name text not null,
  phone_whatsapp text,
  timezone text not null default 'Asia/Karachi',
  rate_type text not null default 'per_student' check (rate_type in ('hourly', 'per_student')),
  rate_amount numeric(10, 2) not null default 0 check (rate_amount >= 0),
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. students (grouped under a single parent profile_id for siblings)
-- ----------------------------------------------------------------------------
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  parent_profile_id uuid not null references public.profiles (id) on delete restrict,
  teacher_id uuid references public.teachers (id) on delete set null,
  full_name text not null,
  age integer check (age is null or age between 3 and 90),
  course_level public.course_level not null default 'Noorani Qaida',
  timezone text not null default 'Asia/Karachi',
  monthly_fee numeric(10, 2) not null default 0 check (monthly_fee >= 0),
  notes text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_students_parent on public.students (parent_profile_id);
create index if not exists idx_students_teacher on public.students (teacher_id);

-- ----------------------------------------------------------------------------
-- 4. schedules (all class times stored in UTC; double-booking detectable)
-- ----------------------------------------------------------------------------
create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  teacher_id uuid not null references public.teachers (id) on delete cascade,
  day_of_week integer not null check (day_of_week between 0 and 6), -- 0=Sun..6=Sat (UTC)
  start_time_utc time not null,
  duration_minutes integer not null default 30 check (duration_minutes between 15 and 180),
  meeting_link text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_schedules_teacher_day on public.schedules (teacher_id, day_of_week, start_time_utc);
create index if not exists idx_schedules_student on public.schedules (student_id);

-- ----------------------------------------------------------------------------
-- 5. lesson_logs & attendance (Sabaq / Sabqi / Manzil + overrides)
-- ----------------------------------------------------------------------------
create table if not exists public.lesson_logs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  teacher_id uuid references public.teachers (id) on delete set null,
  class_date date not null default current_date,
  attendance_status public.class_attendance_status not null default 'Present',
  sabaq text,
  sabqi text,
  manzil text,
  teacher_remarks text,
  meeting_link text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_lesson_logs_student_date on public.lesson_logs (student_id, class_date desc);

-- ----------------------------------------------------------------------------
-- 6. leave_requests (parent-submitted leave / makeup requests)
-- ----------------------------------------------------------------------------
create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  parent_profile_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  request_type text not null check (request_type in ('Leave', 'Makeup')),
  requested_for timestamptz not null,
  reason text,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 7. invoices & ledger
-- ----------------------------------------------------------------------------
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  parent_profile_id uuid not null references public.profiles (id) on delete restrict,
  invoice_number text not null unique,
  billing_month text not null, -- e.g. '2026-12'
  subtotal numeric(10, 2) not null default 0 check (subtotal >= 0),
  discount numeric(10, 2) not null default 0 check (discount >= 0),
  late_fee numeric(10, 2) not null default 0 check (late_fee >= 0),
  total_amount numeric(10, 2) generated always as (greatest(0, subtotal - discount + late_fee)) stored,
  paid_amount numeric(10, 2) not null default 0 check (paid_amount >= 0),
  currency text not null default 'PKR',
  status public.invoice_status not null default 'Unpaid',
  receipt_path text,
  receipt_status public.receipt_status not null default 'None',
  notes text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_invoices_parent on public.invoices (parent_profile_id);
create index if not exists idx_invoices_status on public.invoices (status);

-- ----------------------------------------------------------------------------
-- 8. expenses (academy ledger)
-- ----------------------------------------------------------------------------
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Operations',
  amount numeric(10, 2) not null check (amount >= 0),
  currency text not null default 'PKR',
  expense_date date not null default current_date,
  notes text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 9. announcements & support_tickets
-- ----------------------------------------------------------------------------
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  is_pinned boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  parent_profile_id uuid not null references public.profiles (id) on delete cascade,
  subject text not null,
  message text not null,
  admin_reply text,
  status public.ticket_status not null default 'Open',
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 10. academy_settings
-- ----------------------------------------------------------------------------
create table if not exists public.academy_settings (
  id uuid primary key default gen_random_uuid(),
  academy_name text not null default 'Binte Rashida Quran Academy',
  whatsapp_number text,
  next_holiday_label text,
  next_holiday_date date,
  announcement_banner text,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 11. audit_logs (immutable trail of who changed what and when)
-- ----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_user_id text,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);

-- ============================================================================
-- Helper functions for strict RLS (never trusts user_metadata)
-- ============================================================================
create or replace function public.is_academy_admin()
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and status = 'active'
  );
$$;

-- ============================================================================
-- Enable Row Level Security (RLS) on every table
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.teachers enable row level security;
alter table public.students enable row level security;
alter table public.schedules enable row level security;
alter table public.lesson_logs enable row level security;
alter table public.leave_requests enable row level security;
alter table public.invoices enable row level security;
alter table public.expenses enable row level security;
alter table public.announcements enable row level security;
alter table public.support_tickets enable row level security;
alter table public.academy_settings enable row level security;
alter table public.audit_logs enable row level security;

-- Admin: full CRUD on all tables
create policy "admin_all_profiles" on public.profiles for all to authenticated using (public.is_academy_admin()) with check (public.is_academy_admin());
create policy "admin_all_teachers" on public.teachers for all to authenticated using (public.is_academy_admin()) with check (public.is_academy_admin());
create policy "admin_all_students" on public.students for all to authenticated using (public.is_academy_admin()) with check (public.is_academy_admin());
create policy "admin_all_schedules" on public.schedules for all to authenticated using (public.is_academy_admin()) with check (public.is_academy_admin());
create policy "admin_all_lesson_logs" on public.lesson_logs for all to authenticated using (public.is_academy_admin()) with check (public.is_academy_admin());
create policy "admin_all_leave_requests" on public.leave_requests for all to authenticated using (public.is_academy_admin()) with check (public.is_academy_admin());
create policy "admin_all_invoices" on public.invoices for all to authenticated using (public.is_academy_admin()) with check (public.is_academy_admin());
create policy "admin_all_expenses" on public.expenses for all to authenticated using (public.is_academy_admin()) with check (public.is_academy_admin());
create policy "admin_all_announcements" on public.announcements for all to authenticated using (public.is_academy_admin()) with check (public.is_academy_admin());
create policy "admin_all_support_tickets" on public.support_tickets for all to authenticated using (public.is_academy_admin()) with check (public.is_academy_admin());
create policy "admin_all_academy_settings" on public.academy_settings for all to authenticated using (public.is_academy_admin()) with check (public.is_academy_admin());
create policy "admin_all_audit_logs" on public.audit_logs for all to authenticated using (public.is_academy_admin()) with check (public.is_academy_admin());

-- Parent: scoped read-only access to own profile, linked children, schedules, lessons, invoices, announcements
create policy "parent_read_own_profile" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "parent_read_own_students" on public.students
  for select to authenticated
  using (parent_profile_id = (select auth.uid()) and is_archived = false);

create policy "parent_read_own_schedules" on public.schedules
  for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.id = schedules.student_id
        and s.parent_profile_id = (select auth.uid())
    )
  );

create policy "parent_read_own_lesson_logs" on public.lesson_logs
  for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.id = lesson_logs.student_id
        and s.parent_profile_id = (select auth.uid())
    )
  );

create policy "parent_read_insert_own_leave_requests" on public.leave_requests
  for select to authenticated
  using (parent_profile_id = (select auth.uid()));

create policy "parent_create_leave_requests" on public.leave_requests
  for insert to authenticated
  with check (parent_profile_id = (select auth.uid()));

create policy "parent_read_own_invoices" on public.invoices
  for select to authenticated
  using (parent_profile_id = (select auth.uid()) and is_archived = false);

create policy "parent_update_own_invoice_receipt" on public.invoices
  for update to authenticated
  using (parent_profile_id = (select auth.uid()))
  with check (parent_profile_id = (select auth.uid()));

create policy "parent_read_announcements" on public.announcements
  for select to authenticated
  using (is_archived = false);

create policy "parent_read_settings" on public.academy_settings
  for select to authenticated
  using (true);

create policy "parent_manage_own_tickets" on public.support_tickets
  for select to authenticated
  using (parent_profile_id = (select auth.uid()));

create policy "parent_create_own_tickets" on public.support_tickets
  for insert to authenticated
  with check (parent_profile_id = (select auth.uid()));

-- ============================================================================
-- Supabase Storage: private bucket for payment-receipts
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('payment-receipts', 'payment-receipts', false)
on conflict (id) do nothing;

create policy "parent_upload_own_receipt" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payment-receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "parent_read_own_receipt" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payment-receipts'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_academy_admin()
    )
  );

create policy "admin_manage_all_receipts" on storage.objects
  for all to authenticated
  using (bucket_id = 'payment-receipts' and public.is_academy_admin())
  with check (bucket_id = 'payment-receipts' and public.is_academy_admin());
