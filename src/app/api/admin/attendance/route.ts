import { NextRequest, NextResponse } from 'next/server';
import { buildAbsenceAlertEmail, sendEmail } from '@/lib/email';
import { createServerSupabase, isSupabaseServerConfigured } from '@/lib/supabase/server';
import { attendanceUpdateSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = attendanceUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid attendance payload.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { student_id, student_name, parent_email, class_date, status } = parsed.data;
  const shouldNotify = status === 'absent';
  let parentNotified = false;
  let notifiedAt: string | null = null;

  if (shouldNotify && parent_email) {
    const emailContent = buildAbsenceAlertEmail({
      studentName: student_name || 'your child',
      classDate: class_date,
    });
    const result = await sendEmail({ to: parent_email, ...emailContent });
    parentNotified = result.sent;
    notifiedAt = new Date().toISOString();
  }

  if (isSupabaseServerConfigured()) {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { data, error } = await supabase
      .from('attendance_logs')
      .insert({
        student_id,
        teacher_id: user.id,
        class_date,
        status,
        parent_notified: parentNotified || shouldNotify,
        parent_notified_at: notifiedAt,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ attendance: data, alert_triggered: shouldNotify });
  }

  return NextResponse.json({
    attendance: {
      id: `local-${Date.now()}`,
      student_id,
      class_date,
      status,
      parent_notified: shouldNotify,
      parent_notified_at: notifiedAt,
    },
    alert_triggered: shouldNotify,
  });
}
