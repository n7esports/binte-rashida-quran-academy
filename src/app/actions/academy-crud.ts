'use server';

import { revalidatePath } from 'next/cache';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';

type AllowedTable =
  | 'students'
  | 'teachers'
  | 'schedules'
  | 'lesson_logs'
  | 'leave_requests'
  | 'invoices'
  | 'expenses'
  | 'announcements'
  | 'support_tickets'
  | 'academy_settings';

async function assertAdmin() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Authentication required.');

  const admin = createAdminSupabase();
  if (!admin) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured.');

  const { data: profile } = await admin
    .from('profiles')
    .select('id, user_id, role, status')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'admin' || profile.status !== 'active') {
    throw new Error('Admin privileges required.');
  }
  return { admin, actor: profile };
}

export async function createRecord(table: AllowedTable, payload: Record<string, unknown>) {
  const { admin, actor } = await assertAdmin();

  // Teacher double-booking guard for schedules
  if (table === 'schedules' && payload.teacher_id && payload.day_of_week !== undefined && payload.start_time_utc) {
    const { data: conflict } = await admin
      .from('schedules')
      .select('id')
      .eq('teacher_id', payload.teacher_id)
      .eq('day_of_week', payload.day_of_week)
      .eq('start_time_utc', payload.start_time_utc)
      .eq('is_archived', false)
      .maybeSingle();

    if (conflict) {
      return { error: 'Double-booking detected: this teacher already has a class at that exact UTC time.' };
    }
  }

  const { data, error } = await admin.from(table).insert(payload).select().single();
  if (error) return { error: error.message };

  await admin.from('audit_logs').insert({
    actor_id: actor.id,
    actor_user_id: actor.user_id,
    action: `CREATE_${table.toUpperCase()}`,
    entity_type: table,
    entity_id: data?.id ?? null,
    details: payload,
  });

  revalidatePath('/admin');
  revalidatePath('/parents');
  return { data };
}

export async function updateRecord(
  table: AllowedTable,
  id: string,
  payload: Record<string, unknown>
) {
  const { admin, actor } = await assertAdmin();
  const { data, error } = await admin.from(table).update(payload).eq('id', id).select().single();
  if (error) return { error: error.message };

  await admin.from('audit_logs').insert({
    actor_id: actor.id,
    actor_user_id: actor.user_id,
    action: `UPDATE_${table.toUpperCase()}`,
    entity_type: table,
    entity_id: id,
    details: payload,
  });

  revalidatePath('/admin');
  revalidatePath('/parents');
  return { data };
}

export async function archiveRecord(table: AllowedTable, id: string, archived = true) {
  return updateRecord(table, id, { is_archived: archived });
}

export async function permanentDeleteRecord(table: AllowedTable, id: string) {
  const { admin, actor } = await assertAdmin();
  const { error } = await admin.from(table).delete().eq('id', id);
  if (error) return { error: error.message };

  await admin.from('audit_logs').insert({
    actor_id: actor.id,
    actor_user_id: actor.user_id,
    action: `DELETE_${table.toUpperCase()}`,
    entity_type: table,
    entity_id: id,
    details: {},
  });

  revalidatePath('/admin');
  revalidatePath('/parents');
  return { ok: true };
}
