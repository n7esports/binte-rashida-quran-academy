import { AcademyLanding } from '@/components/AcademyLanding';
import { FALLBACK_FAQS, FALLBACK_PROGRAMS, FALLBACK_TESTIMONIALS } from '@/lib/data';
import { createPublicSupabase } from '@/lib/supabase/server';

export const instant = false;

export default async function HomePage() {
  let programs = FALLBACK_PROGRAMS;
  let faqs = FALLBACK_FAQS;
  let testimonials = FALLBACK_TESTIMONIALS;

  const supabase = createPublicSupabase();
  if (supabase) {
    try {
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

      if (programsRes.data && programsRes.data.length > 0) programs = programsRes.data;
      if (faqsRes.data && faqsRes.data.length > 0) faqs = faqsRes.data;
      if (testimonialsRes.data && testimonialsRes.data.length > 0) {
        testimonials = testimonialsRes.data;
      }
    } catch (error) {
      console.error('[HomePage] Falling back to static seed data:', error);
    }
  }

  return (
    <AcademyLanding
      initialPrograms={programs}
      initialFaqs={faqs}
      initialTestimonials={testimonials}
    />
  );
}
