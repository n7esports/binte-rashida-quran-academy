'use server';

import { revalidatePath } from 'next/cache';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';

const SYNTHETIC_DOMAIN = 'academy.local';

function toSyntheticEmail(userId: string): string {
  return `${userId.trim().toLowerCase()}@${SYNTHETIC_DOMAIN}`;
}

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

async function writeAudit(
  admin: NonNullable<ReturnType<typeof createAdminSupabase>>,
  actor: { id: string; user_id: string },
  action: string,
  entityType: string,
  entityId: string | null,
  details: Record<string, unknown> = {}
) {
  await admin.from('audit_logs').insert({
    actor_id: actor.id,
    actor_user_id: actor.user_id,
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
  });
}

export async function createParentAccount(input: {
  user_id: string;
  password: string;
  full_name: string;
  phone_whatsapp?: string;
  timezone?: string;
  role?: 'parent' | 'teacher';
}) {
  const { admin, actor } = await assertAdmin();
  const cleanUserId = input.user_id.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (cleanUserId.length < 3) {
    return { error: 'User ID must be at least 3 alphanumeric characters.' };
  }
  if (!input.password || input.password.length < 6) {
    return { error: 'Password must be at least 6 characters.' };
  }

  const role = input.role === 'teacher' ? 'teacher' : 'parent';
  const syntheticEmail = toSyntheticEmail(cleanUserId);

  const { data: created, error: authErr } = await admin.auth.admin.createUser({
    email: syntheticEmail,
    password: input.password,
    email_confirm: true,
    user_metadata: { user_id: cleanUserId, role, full_name: input.full_name },
  });

  if (authErr || !created.user) {
    return { error: authErr?.message || 'Failed to create auth user.' };
  }

  const { data: profile, error: profErr } = await admin
    .from('profiles')
    .insert({
      id: created.user.id,
      user_id: cleanUserId,
      role,
      full_name: input.full_name.trim(),
      phone_whatsapp: input.phone_whatsapp?.trim() || null,
      timezone: input.timezone || 'Asia/Karachi',
      status: 'active',
      is_archived: false,
    })
    .select()
    .single();

  if (profErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: profErr.message };
  }

  if (role === 'teacher') {
    await admin.from('teachers').insert({
      profile_id: created.user.id,
      full_name: input.full_name.trim(),
      phone_whatsapp: input.phone_whatsapp?.trim() || null,
      timezone: input.timezone || 'Asia/Karachi',
    });
  }

  await writeAudit(admin, actor, 'CREATE_ACCOUNT', 'profiles', created.user.id, {
    user_id: cleanUserId,
    role,
    full_name: input.full_name.trim(),
  });

  revalidatePath('/admin');
  return { profile, user_id: cleanUserId };
}

export async function resetParentPassword(input: {
  profile_id: string;
  new_password: string;
}) {
  const { admin, actor } = await assertAdmin();
  if (!input.new_password || input.new_password.length < 6) {
    return { error: 'New password must be at least 6 characters.' };
  }

  const { error } = await admin.auth.admin.updateUserById(input.profile_id, {
    password: input.new_password,
  });

  if (error) {
    return { error: error.message };
  }

  await writeAudit(admin, actor, 'RESET_PASSWORD', 'profiles', input.profile_id, {});
  revalidatePath('/admin');
  return { ok: true };
}

export async function toggleUserStatus(input: {
  profile_id: string;
  status: 'active' | 'suspended' | 'archived';
}) {
  const { admin, actor } = await assertAdmin();

  const { error } = await admin
    .from('profiles')
    .update({
      status: input.status,
      is_archived: input.status === 'archived',
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.profile_id);

  if (error) {
    return { error: error.message };
  }

  await writeAudit(admin, actor, 'TOGGLE_STATUS', 'profiles', input.profile_id, {
    status: input.status,
  });
  revalidatePath('/admin');
  return { ok: true };
}

export async function deleteUserAccount(input: { profile_id: string }) {
  const { admin, actor } = await assertAdmin();

  if (input.profile_id === actor.id) {
    return { error: 'Cannot delete the active admin account.' };
  }

  const { error: authErr } = await admin.auth.admin.deleteUser(input.profile_id);
  if (authErr) {
    return { error: authErr.message };
  }

  await writeAudit(admin, actor, 'DELETE_ACCOUNT', 'profiles', input.profile_id, {});
  revalidatePath('/admin');
  return { ok: true };
}
