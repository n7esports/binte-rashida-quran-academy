-- ============================================================================
-- Database Cleanup Script
-- Truncates all non-admin academy operational tables cleanly.
-- Preserves the master admin account in auth.users and public.profiles.
-- ============================================================================

begin;

truncate table
  public.audit_logs,
  public.support_tickets,
  public.announcements,
  public.expenses,
  public.invoices,
  public.leave_requests,
  public.lesson_logs,
  public.schedules,
  public.students,
  public.teachers
restart identity cascade;

-- Remove non-admin profile rows (keeps master admin)
delete from public.profiles where role <> 'admin';

commit;
