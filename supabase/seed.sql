-- ============================================================================
-- Binte Rashida Quran Academy — Seed Data
-- Run after supabase/schema.sql
-- ============================================================================

insert into public.programs (slug, category, title, summary, highlights, icon, is_active, sort_order)
values
  (
    'quran-reading-with-tajweed',
    'Quranic Learning',
    'Quran Reading with Tajweed',
    'Build fluent, confident recitation through correct pronunciation, articulation (Makharij), and foundational Tajweed rules.',
    array[
      'Step-by-step Noorani Qaida and Arabic alphabet mastery',
      'Accurate Makharij (points of articulation) and Sifaat practice',
      'Practical application of Noon Sakinah, Meem Sakinah, and Madd rules',
      'Gentle live correction tailored to each student''s pace'
    ],
    'BookOpen',
    true,
    1
  ),
  (
    'quran-translation-and-tafseer',
    'Quranic Learning',
    'Quran Translation & Tafseer',
    'Understand the meanings, timeless messages, and practical life lessons of the Holy Quran through guided one-to-one reflection.',
    array[
      'Word-by-word and contextual translation of selected Surahs',
      'Age-appropriate Tafseer connecting verses to everyday character',
      'Vocabulary building for common Quranic Arabic terms',
      'Open Q&A space to encourage thoughtful Islamic understanding'
    ],
    'Compass',
    true,
    2
  ),
  (
    'hifz-ul-quran',
    'Quranic Learning',
    'Hifz-ul-Quran',
    'A structured memorisation journey combining daily new lessons with steady revision using the proven Sabaq, Sabqi, and Manzil method.',
    array[
      'Customised daily Sabaq target suited to student capacity',
      'Consistent Sabqi (recent lesson) and Manzil (long-term) revision',
      'Individual memorisation tracker shared with parents',
      'Support for Juz Amma, selected Surahs, or full Quran memorisation'
    ],
    'BookmarkCheck',
    true,
    3
  ),
  (
    'salah-namaz-course',
    'Islamic Studies',
    'Salah (Namaz) Course',
    'Learn the correct method of performing Salah and Wudu with essential steps, accurate recitations, and calm practical guidance.',
    array[
      'Step-by-step Wudu (ablution) procedure and conditions of prayer',
      'Correct postures, sequences, and recitations for all five daily prayers',
      'Practice of Sana, Tashahhud, Durood Ibrahim, and Dua Qunoot',
      'Gentle habit-building support for young learners'
    ],
    'Sun',
    true,
    4
  ),
  (
    'six-kalimas',
    'Islamic Studies',
    'Six Kalimas',
    'Learn and memorise the Six Kalimas with correct Arabic pronunciation, clear translation, and meaningful understanding.',
    array[
      'Correct Tajweed-guided pronunciation for each Kalima',
      'Simple English/Urdu translation to understand core Islamic beliefs',
      'Memory-friendly repetition and gentle weekly review',
      'Written reference sheets shared for home revision'
    ],
    'Sparkles',
    true,
    5
  ),
  (
    'daily-duas-and-supplications',
    'Islamic Studies',
    'Daily Duas & Supplications',
    'Memorise essential Masnoon duas for everyday moments—with their meanings, etiquettes, and practical daily application.',
    array[
      'Morning, evening, mealtime, travel, and bedtime supplications',
      'Clear Arabic pronunciation paired with easy-to-remember meanings',
      'Adab (Islamic etiquette) integrated naturally into daily routines',
      'Weekly revision checkpoints shared with parents'
    ],
    'HeartHandshake',
    true,
    6
  ),
  (
    'specialised-learning-support',
    'Specialised & 1-on-1',
    'Specialised Learning Support',
    'Compassionate, patient, and personalised teaching designed for children with ADHD and other learning differences.',
    array[
      'Shorter, engaging lesson segments that respect attention rhythms',
      'Visual cues, gentle pacing, and encouraging positive reinforcement',
      'Zero pressure or rush—adapted entirely to individual needs',
      'Close collaboration with parents to celebrate every milestone'
    ],
    'Heart',
    true,
    7
  ),
  (
    'one-to-one-online-classes',
    'Specialised & 1-on-1',
    'One-to-One Online Classes',
    'Dedicated live individual sessions where every student receives undivided teacher attention in a calm, distraction-free setting.',
    array[
      '100% private one-to-one live sessions—no crowded group rooms',
      'Flexible global scheduling across UK, US, Canada, Europe, and Pakistan',
      'Direct communication with the dedicated tutor after classes',
      'Consistent weekly rhythm tailored to your family routine'
    ],
    'UserCheck',
    true,
    8
  )
on conflict (slug) do update set
  category = excluded.category,
  title = excluded.title,
  summary = excluded.summary,
  highlights = excluded.highlights,
  icon = excluded.icon,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;

insert into public.faqs (question, answer, category, sort_order)
values
  (
    'How does the 3 Days Free Trial work?',
    'Simply submit the booking form with your preferred program, weekly schedule, and time window. You will receive a reference code (BRQA-XXXXXX) and we will confirm your first three one-to-one live sessions on WhatsApp or email—completely free with no obligation.',
    'Free Trial',
    1
  ),
  (
    'How do you support children with ADHD or learning differences?',
    'Our Specialised Learning Support approach uses shorter, engaging lesson blocks, calm encouragement, visual cues, and flexible pacing. We never rush a child; instead, we adapt each session to their focus window and communicate closely with parents to build confidence and joy in Quran learning.',
    'Specialised Support',
    2
  ),
  (
    'How will parents receive attendance alerts and progress reports?',
    'If a scheduled class is missed, parents are promptly notified so nothing falls through the cracks. Enrolled families also receive regular weekly progress reports highlighting current Surah/lesson focus, classes completed, and encouraging teacher notes inside the Parent Portal and via email/WhatsApp.',
    'Parent Care',
    3
  ),
  (
    'Can we choose our own weekly class days and time zone?',
    'Yes. We offer 3, 4 (most popular), or 5 classes per week across Monday to Sunday. You can select the exact weekdays that fit your family routine and choose a preferred time window regardless of whether you live in Pakistan, the UK, Europe, North America, or the Gulf.',
    'Schedules',
    4
  ),
  (
    'Are all classes strictly one-to-one?',
    'Yes. Every session at Binte Rashida Quran Academy is taught privately one-to-one so the student receives undivided attention, gentle Tajweed correction, and personalised support throughout the entire class.',
    'General',
    5
  )
on conflict do nothing;

insert into public.testimonials (parent_name, country, rating, comment, is_published)
values
  (
    'Ayesha Siddiqui',
    'United Kingdom',
    5.0,
    'My son has ADHD and always struggled to stay focused in group classes. With Binte Rashida Quran Academy, he genuinely looks forward to his one-to-one Quran sessions every week.',
    true
  ),
  (
    'Sadia Rehman',
    'Canada',
    4.9,
    'The weekly progress notes and immediate attendance messages give us complete peace of mind. Both of our daughters have improved their Tajweed noticeably.',
    true
  ),
  (
    'Umar Farooq',
    'Pakistan',
    5.0,
    'Very patient, punctual, and structured teaching. The Sabaq, Sabqi, and Manzil tracking has made Hifz revision calm and consistent for our family.',
    true
  )
on conflict do nothing;
