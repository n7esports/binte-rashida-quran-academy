-- ============================================================================
-- Binte Rashida Quran Academy — PostgreSQL Schema & Row Level Security (RLS)
-- Compatible with Supabase (Postgres 15+)
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper enum types
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('admin', 'teacher', 'parent');
  end if;
  if not exists (select 1 from pg_type where typname = 'trial_status') then
    create type public.trial_status as enum ('pending', 'scheduled', 'completed', 'enrolled', 'cancelled');
  end if;
  if not exists (select 1 from pg_type where typname = 'attendance_status') then
    create type public.attendance_status as enum ('present', 'absent', 'late', 'excused');
  end if;
  if not exists (select 1 from pg_type where typname = 'enrollment_status') then
    create type public.enrollment_status as enum ('active', 'paused', 'completed', 'withdrawn');
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 1. profiles
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'parent',
  full_name text not null,
  email text unique,
  phone_whatsapp text,
  timezone text not null default 'Asia/Karachi',
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. programs
-- ----------------------------------------------------------------------------
create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null check (category in ('Quranic Learning', 'Islamic Studies', 'Specialised & 1-on-1')),
  title text not null,
  summary text not null,
  highlights text[] not null default '{}',
  icon text not null default 'BookOpen',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. faqs
-- ----------------------------------------------------------------------------
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  category text not null default 'General',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. trial_requests
-- ----------------------------------------------------------------------------
create table if not exists public.trial_requests (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  parent_name text not null,
  contact_info text not null,
  student_name text not null,
  student_age integer not null check (student_age between 4 and 80),
  program_id uuid references public.programs (id) on delete set null,
  weekly_frequency integer not null check (weekly_frequency in (3, 4, 5)),
  preferred_days text[] not null default '{}',
  time_window text not null,
  adhd_support_requested boolean not null default false,
  notes text,
  status public.trial_status not null default 'pending',
  assigned_teacher_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_trial_requests_status on public.trial_requests (status);
create index if not exists idx_trial_requests_created_at on public.trial_requests (created_at desc);

-- ----------------------------------------------------------------------------
-- 5. students
-- ----------------------------------------------------------------------------
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.profiles (id) on delete set null,
  teacher_id uuid references public.profiles (id) on delete set null,
  full_name text not null,
  age integer not null check (age between 4 and 80),
  program_id uuid references public.programs (id) on delete set null,
  weekly_frequency integer not null default 4 check (weekly_frequency in (3, 4, 5)),
  preferred_days text[] not null default '{}',
  time_window text not null default 'Afternoon (3 PM - 7 PM)',
  adhd_support_notes text,
  enrollment_status public.enrollment_status not null default 'active',
  created_at timestamptz not null default now()
);

create index if not exists idx_students_parent_id on public.students (parent_id);
create index if not exists idx_students_teacher_id on public.students (teacher_id);

-- ----------------------------------------------------------------------------
-- 6. attendance_logs
-- ----------------------------------------------------------------------------
create table if not exists public.attendance_logs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  teacher_id uuid references public.profiles (id) on delete set null,
  class_date date not null default current_date,
  status public.attendance_status not null,
  parent_notified boolean not null default false,
  parent_notified_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_attendance_logs_student_date on public.attendance_logs (student_id, class_date desc);

-- ----------------------------------------------------------------------------
-- 7. progress_reports
-- ----------------------------------------------------------------------------
create table if not exists public.progress_reports (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  teacher_id uuid references public.profiles (id) on delete set null,
  week_start_date date not null,
  current_focus text not null,
  classes_completed integer not null default 0 check (classes_completed >= 0),
  classes_scheduled integer not null default 4 check (classes_scheduled >= 1),
  rating numeric(2, 1) check (rating between 1.0 and 5.0),
  teacher_note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_progress_reports_student_week on public.progress_reports (student_id, week_start_date desc);

-- ----------------------------------------------------------------------------
-- 8. testimonials
-- ----------------------------------------------------------------------------
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  parent_name text not null,
  country text not null default 'Pakistan',
  rating numeric(2, 1) not null default 5.0 check (rating between 1.0 and 5.0),
  comment text not null,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Helper functions for RLS (uses profiles table; never trusts user_metadata)
-- ============================================================================
create or replace function public.is_staff()
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role in ('admin', 'teacher')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

-- Trigger to auto-create profile row on signup (defaults safely to 'parent')
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, email)
  values (
    new.id,
    'parent',
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================================
-- Enable Row Level Security (RLS) on every public table
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.programs enable row level security;
alter table public.faqs enable row level security;
alter table public.trial_requests enable row level security;
alter table public.students enable row level security;
alter table public.attendance_logs enable row level security;
alter table public.progress_reports enable row level security;
alter table public.testimonials enable row level security;

-- Explicit table grants for Supabase Data API
grant select on public.programs, public.faqs, public.testimonials to anon, authenticated;
grant insert on public.trial_requests to anon, authenticated;
grant select, insert, update, delete on
  public.profiles,
  public.programs,
  public.faqs,
  public.trial_requests,
  public.students,
  public.attendance_logs,
  public.progress_reports,
  public.testimonials
to authenticated;

-- ----------------------------------------------------------------------------
-- RLS Policies: profiles
-- ----------------------------------------------------------------------------
create policy "Users can view own profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id or public.is_staff());

create policy "Users can update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id and role = (select p.role from public.profiles p where p.id = (select auth.uid())));

create policy "Admins can manage profiles" on public.profiles
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- RLS Policies: programs & faqs & testimonials
-- ----------------------------------------------------------------------------
create policy "Public can view active programs" on public.programs
  for select to anon, authenticated
  using (is_active = true or public.is_staff());

create policy "Staff can manage programs" on public.programs
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "Public can view active faqs" on public.faqs
  for select to anon, authenticated
  using (is_active = true or public.is_staff());

create policy "Staff can manage faqs" on public.faqs
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "Public can view published testimonials" on public.testimonials
  for select to anon, authenticated
  using (is_published = true or public.is_staff());

create policy "Staff can manage testimonials" on public.testimonials
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- ----------------------------------------------------------------------------
-- RLS Policies: trial_requests
-- ----------------------------------------------------------------------------
create policy "Anyone can submit a trial request" on public.trial_requests
  for insert to anon, authenticated
  with check (true);

create policy "Staff can view trial requests" on public.trial_requests
  for select to authenticated
  using (public.is_staff());

create policy "Staff can update trial requests" on public.trial_requests
  for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "Admins can delete trial requests" on public.trial_requests
  for delete to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- RLS Policies: students
-- ----------------------------------------------------------------------------
create policy "Parents can view own children" on public.students
  for select to authenticated
  using (parent_id = (select auth.uid()) or public.is_staff());

create policy "Staff can manage students" on public.students
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- ----------------------------------------------------------------------------
-- RLS Policies: attendance_logs
-- ----------------------------------------------------------------------------
create policy "Parents can view own children attendance" on public.attendance_logs
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1 from public.students s
      where s.id = attendance_logs.student_id
        and s.parent_id = (select auth.uid())
    )
  );

create policy "Staff can manage attendance logs" on public.attendance_logs
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- ----------------------------------------------------------------------------
-- RLS Policies: progress_reports
-- ----------------------------------------------------------------------------
create policy "Parents can view own children progress reports" on public.progress_reports
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1 from public.students s
      where s.id = progress_reports.student_id
        and s.parent_id = (select auth.uid())
    )
  );

create policy "Staff can manage progress reports" on public.progress_reports
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- ----------------------------------------------------------------------------
-- 9. Username-based Parent Accounts & Trial Phone/Email Columns
--    (Safe to re-run on an existing database)
-- ----------------------------------------------------------------------------
alter table public.trial_requests
  add column if not exists phone_whatsapp text,
  add column if not exists email text;

create table if not exists public.parent_accounts (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  full_name text not null,
  email text,
  phone_whatsapp text,
  student_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_parent_accounts_username on public.parent_accounts (lower(username));

alter table public.parent_accounts enable row level security;

-- Only server-side service_role (admin API routes) manages parent_accounts directly.
-- No public anon/authenticated read policy so password hashes are never exposed.
revoke all on public.parent_accounts from anon, authenticated;

