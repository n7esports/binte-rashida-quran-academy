import { NextResponse } from 'next/server';
import { FALLBACK_FAQS, FALLBACK_PROGRAMS, FALLBACK_TESTIMONIALS } from '@/lib/data';
import { createServerSupabase, isSupabaseServerConfigured } from '@/lib/supabase/server';

export async function GET() {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json({
      source: 'fallback',
      programs: FALLBACK_PROGRAMS,
      faqs: FALLBACK_FAQS,
      testimonials: FALLBACK_TESTIMONIALS,
    });
  }

  try {
    const supabase = await createServerSupabase();
    const [programsRes, faqsRes, testimonialsRes] = await Promise.all([
      supabase
        .from('programs')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
      supabase
        .from('faqs')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
      supabase
        .from('testimonials')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: false }),
    ]);

    return NextResponse.json({
      source: 'supabase',
      programs:
        programsRes.data && programsRes.data.length > 0 ? programsRes.data : FALLBACK_PROGRAMS,
      faqs: faqsRes.data && faqsRes.data.length > 0 ? faqsRes.data : FALLBACK_FAQS,
      testimonials:
        testimonialsRes.data && testimonialsRes.data.length > 0
          ? testimonialsRes.data
          : FALLBACK_TESTIMONIALS,
    });
  } catch (error) {
    console.error('[GET /api/programs]', error);
    return NextResponse.json({
      source: 'fallback',
      programs: FALLBACK_PROGRAMS,
      faqs: FALLBACK_FAQS,
      testimonials: FALLBACK_TESTIMONIALS,
    });
  }
}
