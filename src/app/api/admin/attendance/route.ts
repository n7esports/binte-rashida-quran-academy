import { NextRequest, NextResponse } from 'next/server';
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

  const { student_id, class_date, status } = parsed.data;
  const shouldNotify = status === 'absent';
  const notifiedAt = shouldNotify ? new Date().toISOString() : null;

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
        parent_notified: shouldNotify,
        parent_notified_at: notifiedAt,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ attendance: data, alert_via_whatsapp: shouldNotify });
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
    alert_via_whatsapp: shouldNotify,
  });
}
