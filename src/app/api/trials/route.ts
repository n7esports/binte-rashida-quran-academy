import { NextRequest, NextResponse } from 'next/server';
import { FALLBACK_PROGRAMS } from '@/lib/data';
import { buildTrialConfirmationEmail, sendEmail } from '@/lib/email';
import { checkRateLimit, generateReferenceCode } from '@/lib/rate-limit';
import { createAdminSupabase, isSupabaseServerConfigured } from '@/lib/supabase/server';
import { trialRequestSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!checkRateLimit(`trials:${ip}`, 8, 60_000)) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a minute and try again.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = trialRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please check the highlighted form fields.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const referenceCode = generateReferenceCode();
  const matchedProgram = FALLBACK_PROGRAMS.find(
    (p) => p.id === input.program_id || p.slug === input.program_id || p.title === input.program_id
  );
  const programTitle = matchedProgram?.title || input.program_id;

  let persisted = false;
  if (isSupabaseServerConfigured()) {
    try {
      const admin = createAdminSupabase();
      if (admin) {
        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            input.program_id
          );
        const { error } = await admin.from('trial_requests').insert({
          reference_code: referenceCode,
          parent_name: input.parent_name,
          contact_info: input.contact_info,
          student_name: input.student_name,
          student_age: input.student_age,
          program_id: isUuid ? input.program_id : null,
          weekly_frequency: input.weekly_frequency,
          preferred_days: input.preferred_days,
          time_window: input.time_window,
          adhd_support_requested: input.adhd_support_requested,
          notes: input.notes || null,
          status: 'pending',
        });
        if (error) {
          console.error('[POST /api/trials] Supabase insert error:', error);
        } else {
          persisted = true;
        }
      }
    } catch (err) {
      console.error('[POST /api/trials] Unexpected DB error:', err);
    }
  }

  const emailContent = buildTrialConfirmationEmail({
    referenceCode,
    parentName: input.parent_name,
    studentName: input.student_name,
    programTitle,
    weeklyFrequency: input.weekly_frequency,
    preferredDays: input.preferred_days,
    timeWindow: input.time_window,
    adhdSupport: input.adhd_support_requested,
  });

  const recipients: string[] = [];
  if (input.contact_info.includes('@')) {
    recipients.push(input.contact_info);
  }
  if (process.env.ACADEMY_NOTIFICATION_EMAIL) {
    recipients.push(process.env.ACADEMY_NOTIFICATION_EMAIL);
  }

  const emailResult =
    recipients.length > 0
      ? await sendEmail({ to: recipients, ...emailContent })
      : { sent: false, provider: 'none' };

  return NextResponse.json(
    {
      reference_code: referenceCode,
      program_title: programTitle,
      persisted,
      email_sent: emailResult.sent,
      summary: {
        parent_name: input.parent_name,
        contact_info: input.contact_info,
        student_name: input.student_name,
        student_age: input.student_age,
        program_title: programTitle,
        weekly_frequency: input.weekly_frequency,
        preferred_days: input.preferred_days,
        time_window: input.time_window,
        adhd_support_requested: input.adhd_support_requested,
      },
    },
    { status: 201 }
  );
}
