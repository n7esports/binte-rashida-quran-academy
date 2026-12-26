import type { FaqItem, Program, Testimonial } from './types';

export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '923088560002';

export const DEFAULT_WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  'Assalam o Alaikum, I visited the Binte Rashida Quran Academy website and would like to inquire about your Quran learning services and the 3-day free trial.'
)}`;

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const TIME_WINDOWS = [
  'Morning (8 AM – 12 PM)',
  'Afternoon (12 PM – 4 PM)',
  'Evening (4 PM – 8 PM)',
  'Night (8 PM – 11 PM)',
  'Flexible / Discuss on WhatsApp',
] as const;

export const FALLBACK_PROGRAMS: Program[] = [
  {
    id: 'prog-tajweed',
    slug: 'quran-reading-with-tajweed',
    category: 'Quranic Learning',
    title: 'Quran Reading with Tajweed',
    summary:
      'Build fluent, confident recitation through correct pronunciation, articulation (Makharij), and foundational Tajweed rules.',
    highlights: [
      'Step-by-step Noorani Qaida and Arabic alphabet mastery',
      'Accurate Makharij (points of articulation) and Sifaat practice',
      'Practical application of Noon Sakinah, Meem Sakinah, and Madd rules',
      'Gentle live correction tailored to each student’s pace',
    ],
    icon: 'BookOpen',
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'prog-tafseer',
    slug: 'quran-translation-and-tafseer',
    category: 'Quranic Learning',
    title: 'Quran Translation & Tafseer',
    summary:
      'Understand the meanings, timeless messages, and practical life lessons of the Holy Quran through guided one-to-one reflection.',
    highlights: [
      'Word-by-word and contextual translation of selected Surahs',
      'Age-appropriate Tafseer connecting verses to everyday character',
      'Vocabulary building for common Quranic Arabic terms',
      'Open Q&A space to encourage thoughtful Islamic understanding',
    ],
    icon: 'Compass',
    is_active: true,
    sort_order: 2,
  },
  {
    id: 'prog-hifz',
    slug: 'hifz-ul-quran',
    category: 'Quranic Learning',
    title: 'Hifz-ul-Quran',
    summary:
      'Structured memorisation program with regular revision (Sabaq, Sabqi, Manzil) and individual progress monitoring.',
    highlights: [
      'Customised daily Sabaq target suited to student capacity',
      'Consistent Sabqi (recent lesson) and Manzil (long-term) revision',
      'Individual memorisation tracker shared with parents',
      'Support for Juz Amma, selected Surahs, or full Quran memorisation',
    ],
    icon: 'BookmarkCheck',
    is_active: true,
    sort_order: 3,
  },
  {
    id: 'prog-salah',
    slug: 'salah-namaz-course',
    category: 'Islamic Studies',
    title: 'Salah (Namaz) Course',
    summary:
      'Correct method of performing Salah, Wudu, essential steps, recitations, and practical guidance.',
    highlights: [
      'Step-by-step Wudu (ablution) procedure and conditions of prayer',
      'Correct postures, sequences, and recitations for all five daily prayers',
      'Practice of Sana, Tashahhud, Durood Ibrahim, and Dua Qunoot',
      'Gentle habit-building support for young learners',
    ],
    icon: 'Sun',
    is_active: true,
    sort_order: 4,
  },
  {
    id: 'prog-kalimas',
    slug: 'six-kalimas',
    category: 'Islamic Studies',
    title: 'Six Kalimas',
    summary:
      'Learn and memorise the Six Kalimas with correct pronunciation and understanding.',
    highlights: [
      'Correct Tajweed-guided pronunciation for each Kalima',
      'Simple English and Urdu translation to understand core beliefs',
      'Memory-friendly repetition and gentle weekly review',
      'Written reference sheets shared for home revision',
    ],
    icon: 'Sparkles',
    is_active: true,
    sort_order: 5,
  },
  {
    id: 'prog-duas',
    slug: 'daily-duas-and-supplications',
    category: 'Islamic Studies',
    title: 'Daily Duas & Supplications',
    summary:
      'Essential daily duas for everyday activities with meanings and practical application.',
    highlights: [
      'Morning, evening, mealtime, travel, and bedtime supplications',
      'Clear Arabic pronunciation paired with easy-to-remember meanings',
      'Adab (Islamic etiquette) integrated naturally into daily routines',
      'Weekly revision checkpoints shared with parents',
    ],
    icon: 'HeartHandshake',
    is_active: true,
    sort_order: 6,
  },
  {
    id: 'prog-specialised',
    slug: 'specialised-learning-support',
    category: 'Specialised & 1-on-1',
    title: 'Specialised Learning Support',
    summary:
      'Additional attention and an engaging, personalised teaching approach for children with ADHD and other learning differences. Lessons are adapted to support learning pace, participation, and individual needs.',
    highlights: [
      'Shorter, engaging lesson segments that respect attention rhythms',
      'Visual cues, gentle pacing, and encouraging positive reinforcement',
      'Zero pressure or rush—adapted entirely to individual needs',
      'Close collaboration with parents to celebrate every milestone',
    ],
    icon: 'Heart',
    is_active: true,
    sort_order: 7,
  },
  {
    id: 'prog-one-to-one',
    slug: 'one-to-one-online-classes',
    category: 'Specialised & 1-on-1',
    title: 'One-to-One Online Classes',
    summary:
      'Dedicated one-to-one live sessions giving every student undivided teacher attention.',
    highlights: [
      '100% private one-to-one live sessions—no crowded group rooms',
      'Flexible global scheduling across UK, US, Canada, Europe, and Pakistan',
      'Direct communication with the dedicated tutor after classes',
      'Consistent weekly rhythm tailored to your family routine',
    ],
    icon: 'UserCheck',
    is_active: true,
    sort_order: 8,
  },
];

export const FALLBACK_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'How does the 3 Days Free Trial work?',
    answer:
      'Submit the free trial form with your preferred program, weekly frequency, and time window. You will immediately receive a unique booking reference code (BRQA-XXXXXX). We will confirm your three private one-to-one sessions via WhatsApp or email with zero obligation.',
    category: 'Free Trial',
    sort_order: 1,
  },
  {
    id: 'faq-2',
    question: 'How do you support children with ADHD or learning differences?',
    answer:
      'Our Specialised Learning Support approach uses shorter, engaging lesson segments, visual cues, gentle pacing, and calm positive reinforcement. Every session is adapted to support your child’s comfort, attention span, and confidence—never rushed.',
    category: 'Specialised Support',
    sort_order: 2,
  },
  {
    id: 'faq-3',
    question: 'How are parents kept updated on attendance and progress?',
    answer:
      'If a scheduled class is missed, parents receive a prompt attendance alert so nothing goes unnoticed. Enrolled families also receive regular weekly progress reports detailing the current lesson focus, classes completed, and encouraging teacher notes in the Parent Portal and via email/WhatsApp.',
    category: 'Parent Care',
    sort_order: 3,
  },
  {
    id: 'faq-4',
    question: 'Can we choose our own weekly schedule and time zone?',
    answer:
      'Yes. You can choose 3, 4 (Most Popular), or 5 classes per week across Monday through Sunday. Use our interactive schedule builder to pick the exact days that fit your family routine, anywhere in the world.',
    category: 'Schedules',
    sort_order: 4,
  },
  {
    id: 'faq-5',
    question: 'Are all classes strictly one-to-one?',
    answer:
      'Yes. Every class at Binte Rashida Quran Academy is taught privately one-to-one so every student receives undivided teacher attention, accurate Tajweed feedback, and personalised pacing.',
    category: 'General',
    sort_order: 5,
  },
];

export const FALLBACK_TESTIMONIALS: Testimonial[] = [
  {
    id: 'test-1',
    parent_name: 'Ayesha Siddiqui',
    country: 'United Kingdom',
    rating: 5.0,
    comment:
      'My son has ADHD and always struggled to stay focused in group classes. With Binte Rashida Quran Academy, he genuinely looks forward to his one-to-one Quran sessions every week.',
    is_published: true,
  },
  {
    id: 'test-2',
    parent_name: 'Sadia Rehman',
    country: 'Canada',
    rating: 4.9,
    comment:
      'The weekly progress notes and immediate attendance messages give us complete peace of mind. Both of our daughters have improved their Tajweed noticeably.',
    is_published: true,
  },
  {
    id: 'test-3',
    parent_name: 'Umar Farooq',
    country: 'Pakistan',
    rating: 5.0,
    comment:
      'Very patient, punctual, and structured teaching. The Sabaq, Sabqi, and Manzil tracking has made Hifz revision calm and consistent for our family.',
    is_published: true,
  },
];
