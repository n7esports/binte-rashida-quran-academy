import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase, isSupabaseServerConfigured } from '@/lib/supabase/server';

const convertSchema = z.object({
  trial_id: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = convertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid trial_id UUID is required.' }, { status: 400 });
  }

  if (!isSupabaseServerConfigured()) {
    return NextResponse.json({
      converted: true,
      message: 'Connect Supabase environment variables to persist conversions to PostgreSQL.',
    });
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const { data: trial, error: trialErr } = await supabase
    .from('trial_requests')
    .select('*')
    .eq('id', parsed.data.trial_id)
    .single();

  if (trialErr || !trial) {
    return NextResponse.json({ error: 'Trial request not found.' }, { status: 404 });
  }

  const { data: student, error: studentErr } = await supabase
    .from('students')
    .insert({
      teacher_id: trial.assigned_teacher_id || user.id,
      full_name: trial.student_name,
      age: trial.student_age,
      program_id: trial.program_id,
      weekly_frequency: trial.weekly_frequency,
      preferred_days: trial.preferred_days,
      time_window: trial.time_window,
      adhd_support_notes: trial.adhd_support_requested
        ? 'Specialised ADHD / individual pacing support requested during trial.'
        : null,
      enrollment_status: 'active',
    })
    .select()
    .single();

  if (studentErr) {
    return NextResponse.json({ error: studentErr.message }, { status: 500 });
  }

  await supabase
    .from('trial_requests')
    .update({ status: 'enrolled' })
    .eq('id', parsed.data.trial_id);

  return NextResponse.json({ converted: true, student }, { status: 201 });
}
