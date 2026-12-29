import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession, hashPassword } from '@/lib/auth';
import { createAdminSupabase } from '@/lib/supabase/server';
import { parentAccountCreateSchema } from '@/lib/validation';

async function requireAdmin() {
  const session = await getCurrentSession();
  if (!session || session.role !== 'admin') {
    return null;
  }
  return session;
}

export async function GET() {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const admin = createAdminSupabase();
  if (!admin) {
    return NextResponse.json({ source: 'local', parents: [] });
  }

  const { data, error } = await admin
    .from('parent_accounts')
    .select('id, username, full_name, email, phone_whatsapp, student_name, is_active, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message, source: 'supabase', parents: [] }, { status: 500 });
  }

  return NextResponse.json({ source: 'supabase', parents: data || [] });
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = parentAccountCreateSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || 'Invalid parent profile fields.';
    return NextResponse.json({ error: firstIssue, details: parsed.error.flatten() }, { status: 400 });
  }

  const input = parsed.data;
  const cleanUsername = input.username.trim().toLowerCase();
  const passwordHash = hashPassword(input.password);

  const admin = createAdminSupabase();
  if (!admin) {
    return NextResponse.json({
      source: 'local',
      parent: {
        id: `local-${Date.now()}`,
        username: cleanUsername,
        full_name: input.full_name,
        email: input.email || null,
        phone_whatsapp: input.phone_whatsapp || null,
        student_name: input.student_name || null,
        is_active: true,
        created_at: new Date().toISOString(),
      },
      warning: 'Supabase service role key is not configured — saved in browser preview only.',
    }, { status: 201 });
  }

  const { data, error } = await admin
    .from('parent_accounts')
    .insert({
      username: cleanUsername,
      password_hash: passwordHash,
      full_name: input.full_name,
      email: input.email || null,
      phone_whatsapp: input.phone_whatsapp || null,
      student_name: input.student_name || null,
      is_active: true,
    })
    .select('id, username, full_name, email, phone_whatsapp, student_name, is_active, created_at')
    .single();

  if (error) {
    const msg =
      error.code === '23505'
        ? 'That username already exists. Please choose another username.'
        : error.message;
    return NextResponse.json({ error: msg }, { status: 409 });
  }

  return NextResponse.json({ source: 'supabase', parent: data }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Parent profile id is required.' }, { status: 400 });
  }

  const admin = createAdminSupabase();
  if (!admin || id.startsWith('local-')) {
    return NextResponse.json({ deleted: true, source: 'local' });
  }

  const { error } = await admin.from('parent_accounts').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, source: 'supabase' });
}
