'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { sendEmailJsNotification } from '@/lib/emailjs';
import {
  ArrowRight,
  Bell,
  BookOpen,
  BookmarkCheck,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Copy,
  FileText,
  Globe,
  Heart,
  HeartHandshake,
  Menu,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { FaqItem, Program, ProgramCategory, Testimonial } from '@/lib/types';
import { DEFAULT_WHATSAPP_URL, TIME_WINDOWS, WEEKDAYS, buildWhatsAppUrl } from '@/lib/data';
import { BrandLogo } from './BrandLogo';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  BookOpen,
  Compass,
  BookmarkCheck,
  Sun,
  Sparkles,
  HeartHandshake,
  Heart,
  UserCheck,
};

interface AcademyLandingProps {
  initialPrograms: Program[];
  initialFaqs: FaqItem[];
  initialTestimonials: Testimonial[];
}

interface TrialConfirmation {
  reference_code: string;
  program_title: string;
  summary: {
    parent_name: string;
    contact_info: string;
    student_name: string;
    student_age: number;
    program_title: string;
    weekly_frequency: number;
    preferred_days: string[];
    time_window: string;
    adhd_support_requested: boolean;
  };
}

const CATEGORIES: Array<'All Programs' | ProgramCategory> = [
  'All Programs',
  'Quranic Learning',
  'Islamic Studies',
  'Specialised & 1-on-1',
];

const NAV_LINKS = [
  { label: 'Home', href: '#top' },
  { label: 'Courses', href: '#programs' },
  { label: 'About', href: '#specialised' },
  { label: 'Parent Care', href: '#parent-support' },
  { label: 'Schedules', href: '#schedules' },
  { label: 'FAQ', href: '#faq' },
];

export function AcademyLanding({
  initialPrograms,
  initialFaqs,
  initialTestimonials,
}: AcademyLandingProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'All Programs' | ProgramCategory>(
    'All Programs'
  );
  const [selectedProgramModal, setSelectedProgramModal] = useState<Program | null>(null);
  const [parentTab, setParentTab] = useState<'progress' | 'attendance'>('progress');
  const [openFaqId, setOpenFaqId] = useState<string>(initialFaqs[0]?.id || '');

  // Interactive schedule builder state
  const [scheduleFreq, setScheduleFreq] = useState<3 | 4 | 5>(4);
  const [scheduleDays, setScheduleDays] = useState<string[]>(['Mon', 'Tue', 'Thu', 'Fri']);

  // Free trial form state
  const [parentName, setParentName] = useState('');
  const [phoneWhatsapp, setPhoneWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentAge, setStudentAge] = useState('8');
  const [selectedProgramId, setSelectedProgramId] = useState(
    initialPrograms[0]?.id || 'prog-tajweed'
  );
  const [trialFreq, setTrialFreq] = useState<3 | 4 | 5>(4);
  const [trialDays, setTrialDays] = useState<string[]>(['Mon', 'Tue', 'Thu', 'Fri']);
  const [timeWindow, setTimeWindow] = useState<string>(TIME_WINDOWS[2]);
  const [adhdSupport, setAdhdSupport] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<TrialConfirmation | null>(null);

  // Toast positioned above floating WhatsApp button
  const [toast, setToast] = useState<string | null>(null);
  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  const filteredPrograms = useMemo(() => {
    if (activeCategory === 'All Programs') return initialPrograms;
    return initialPrograms.filter((p) => p.category === activeCategory);
  }, [activeCategory, initialPrograms]);

  function scrollToSection(id: string) {
    setMobileMenuOpen(false);
    const el = document.getElementById(id.replace('#', ''));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function toggleScheduleDay(day: string) {
    setScheduleDays((prev) => {
      if (prev.includes(day)) {
        return prev.filter((d) => d !== day);
      }
      if (prev.length >= scheduleFreq) {
        return [...prev.slice(1), day];
      }
      return [...prev, day];
    });
  }

  function toggleTrialDay(day: string) {
    setTrialDays((prev) => {
      if (prev.includes(day)) return prev.filter((d) => d !== day);
      return [...prev, day];
    });
  }

  function handleScheduleFreqChange(freq: 3 | 4 | 5) {
    setScheduleFreq(freq);
    setScheduleDays((prev) => {
      if (prev.length > freq) return prev.slice(0, freq);
      if (prev.length < freq) {
        const missing = WEEKDAYS.filter((d) => !prev.includes(d)).slice(0, freq - prev.length);
        return [...prev, ...missing];
      }
      return prev;
    });
  }

  function applyScheduleToForm() {
    setTrialFreq(scheduleFreq);
    setTrialDays(scheduleDays);
    showToast(`Applied ${scheduleFreq} classes/week (${scheduleDays.join(', ')}) to the trial form.`);
    scrollToSection('free-trial');
  }

  function preselectProgramForTrial(program: Program, enableAdhd = false) {
    setSelectedProgramId(program.id);
    if (enableAdhd || program.slug === 'specialised-learning-support') {
      setAdhdSupport(true);
    }
    setSelectedProgramModal(null);
    setConfirmation(null);
    showToast(`${program.title} selected in your Free Trial form.`);
    scrollToSection('free-trial');
  }

  async function handleTrialSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (trialDays.length === 0) {
      setFormError('Please select at least one preferred day.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/trials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parent_name: parentName,
          phone_whatsapp: phoneWhatsapp,
          email,
          student_name: studentName,
          student_age: Number(studentAge),
          program_id: selectedProgramId,
          weekly_frequency: trialFreq,
          preferred_days: trialDays,
          time_window: timeWindow,
          adhd_support_requested: adhdSupport,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Could not submit your request. Please try again.');
        return;
      }

      // Send booking alert via EmailJS (non-blocking so booking confirmation always shows)
      sendEmailJsNotification({
        name: parentName,
        time: new Date().toLocaleString(),
        email,
        reference_code: data.reference_code,
        parent_name: parentName,
        contact_info: `${phoneWhatsapp} | ${email}`,
        student_name: studentName,
        student_age: studentAge,
        program_title: data.program_title,
        weekly_frequency: trialFreq,
        preferred_days: trialDays.join(', '),
        time_window: timeWindow,
        adhd_support: adhdSupport ? 'Yes (ADHD / individual pacing requested)' : 'No',
        notes: notes || 'None',
      }).then((result) => {
        if (!result.ok && result.error) {
          console.warn('[emailjs]', result.error);
        }
      });

      setConfirmation(data);
      showToast(`Trial booked! Reference: ${data.reference_code}`);
    } catch {
      setFormError('Network error. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function buildBookingSummaryText(conf: TrialConfirmation): string {
    const s = conf.summary;
    return [
      `Binte Rashida Quran Academy — 3-Day Free Trial`,
      `Reference Code: ${conf.reference_code}`,
      `Parent/Guardian: ${s.parent_name}`,
      `Contact: ${s.contact_info}`,
      `Student: ${s.student_name} (Age ${s.student_age})`,
      `Program: ${s.program_title}`,
      `Schedule: ${s.weekly_frequency} classes/week (${s.preferred_days.join(', ')})`,
      `Time Window: ${s.time_window}`,
      s.adhd_support_requested ? `Specialised Support: ADHD / individual pacing requested` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  async function copyBookingSummary() {
    if (!confirmation) return;
    try {
      await navigator.clipboard.writeText(buildBookingSummaryText(confirmation));
      showToast('Booking summary copied to clipboard.');
    } catch {
      showToast('Unable to copy automatically. Please select and copy the reference code.');
    }
  }

  return (
    <div id="top" className="min-h-screen dot-pattern-surface text-[#27403A]">
      {/* 1. Top Announcement Bar */}
      <div className="bg-[#4B7268] text-white text-center text-xs sm:text-sm py-2.5 px-4 font-medium tracking-wide">
        One-to-One Online Quran &amp; Islamic Studies{' '}
        <span className="mx-2 text-[#B1D3B9]">|</span>{' '}
        <button
          type="button"
          onClick={() => scrollToSection('free-trial')}
          className="underline underline-offset-4 hover:text-[#E6F2DD] transition-colors cursor-pointer"
        >
          Start Your 3 Days Free Trial
        </button>
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-[#FAFDF8]/95 backdrop-blur-md border-b border-[#B1D3B9]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('top');
            }}
            className="focus:outline-none"
          >
            <BrandLogo variant="light" />
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#27403A]">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.href);
                }}
                className="hover:text-[#4B7268] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            <Link
              href="/parents"
              className="text-sm font-medium text-[#4B7268] hover:text-[#27403A] px-3 py-2 transition-colors"
            >
              Parents
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('free-trial')}
              className="bg-[#4B7268] hover:bg-[#27403A] text-white text-sm font-medium px-5 py-2.5 rounded-full transition-colors cursor-pointer"
            >
              3-Day Free Trial
            </button>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg border border-[#B1D3B9] text-[#27403A]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#B1D3B9]/60 bg-[#FAFDF8] px-4 py-4 space-y-2 shadow-lg">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.href);
                }}
                className="block py-2.5 px-3 rounded-lg text-sm font-medium text-[#27403A] hover:bg-[#E6F2DD]"
              >
                {link.label}
              </a>
            ))}
            <div className="pt-2 flex flex-col gap-2 border-t border-[#B1D3B9]/50">
              <Link
                href="/parents"
                className="py-2.5 px-3 rounded-lg text-sm font-medium text-[#4B7268] hover:bg-[#E6F2DD]"
              >
                Parent Portal
              </Link>
              <button
                type="button"
                onClick={() => scrollToSection('free-trial')}
                className="mt-1 bg-[#4B7268] text-white text-sm font-medium py-3 rounded-full"
              >
                Book 3-Day Free Trial
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] text-[#4B7268]">
              <span className="w-8 h-px bg-[#659287]" />
              Dedicated One-to-One Online Learning
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#27403A] leading-[1.08] tracking-tight">
              A Meaningful Journey Towards Quranic Learning &amp; Practice
            </h1>
            <p className="text-base sm:text-lg text-[#27403A]/80 leading-relaxed max-w-2xl">
              Self-paced one-to-one online sessions thoughtfully designed for children and adults.
              From structured Tajweed and Hifz-ul-Quran programs to compassionate, individualised
              support for diverse learning needs—every lesson is calm, focused, and deeply caring.
            </p>
            <div className="flex flex-col sm:flex-row gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => scrollToSection('free-trial')}
                className="inline-flex items-center justify-center gap-2 bg-[#4B7268] hover:bg-[#27403A] text-white font-medium px-7 py-3.5 rounded-full transition-colors cursor-pointer"
              >
                Book 3 Days Free Trial
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('programs')}
                className="inline-flex items-center justify-center gap-2 border border-[#659287] text-[#27403A] hover:bg-[#E6F2DD] font-medium px-7 py-3.5 rounded-full transition-colors cursor-pointer"
              >
                Explore Programs
              </button>
            </div>
            <div className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#4B7268]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#659287]" />
                No obligation 3-day trial
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#659287]" />
                Flexible global timings
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#659287]" />
                ADHD-friendly pacing
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="relative p-3 border border-[#B1D3B9] arch-outline bg-[#E6F2DD]/40">
              <div className="overflow-hidden arch-frame aspect-[3/4] bg-[#E6F2DD]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/hero-quran-study.jpg"
                  alt="Open Quran on a wooden rehal in serene natural light"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Floating callout card */}
            <div className="absolute -bottom-5 -left-2 sm:-left-6 bg-white border border-[#B1D3B9] rounded-2xl p-4 shadow-lg max-w-[260px]">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F2DD] text-[#4B7268]">
                  <Heart className="w-5 h-5" />
                </span>
                <div>
                  <p className="font-serif text-lg font-semibold leading-tight text-[#27403A]">
                    ADHD &amp; Learning Support
                  </p>
                  <p className="text-xs text-[#4B7268] mt-1 leading-snug">
                    Patient, personalised pacing designed to build focus and confidence.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Trust & Experience Bar */}
      <section className="bg-[#4B7268] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 md:grid-cols-5 gap-6 text-center md:text-left">
          {[
            { value: '1+ Year', label: 'Teaching Experience', icon: Clock },
            { value: '25+ Students', label: 'Learning Worldwide', icon: Users },
            { value: '4.8+ / 5', label: 'Rated by Students & Parents', icon: Star },
            { value: 'Dedicated Tutor', label: 'Self-Employed Teacher', icon: UserCheck },
            { value: 'Global Timings', label: 'Flexible 1-on-1 Online Care', icon: Globe },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.value} className="flex flex-col md:flex-row items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#E6F2DD]">
                  <Icon className="w-5 h-5" />
                </span>
                <div>
                  <p className="font-serif text-xl font-semibold leading-tight">{item.value}</p>
                  <p className="text-xs text-[#E6F2DD]/90 mt-0.5">{item.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Courses & Learning Programs */}
      <section id="programs" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4B7268]">
            Courses &amp; Curriculum
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#27403A]">
            Structured Learning Programs
          </h2>
          <p className="text-sm sm:text-base text-[#27403A]/75 leading-relaxed">
            Every program is delivered privately one-to-one with clear milestones, gentle feedback,
            and regular updates for parents.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="mt-10 flex flex-wrap justify-center gap-2.5">
          {CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`px-5 py-2.5 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#4B7268] text-white border-[#4B7268]'
                    : 'bg-white text-[#27403A] border-[#B1D3B9] hover:bg-[#E6F2DD]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Program Cards Grid */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredPrograms.map((program) => {
            const Icon = ICON_MAP[program.icon] || BookOpen;
            return (
              <article
                key={program.id}
                className="group bg-white border border-[#B1D3B9] rounded-2xl p-6 flex flex-col justify-between hover:border-[#659287] hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#E6F2DD] text-[#4B7268]">
                      <Icon className="w-5 h-5" strokeWidth={1.75} />
                    </span>
                    <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#E6F2DD]/70 text-[#4B7268] border border-[#B1D3B9]/70">
                      {program.category}
                    </span>
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-[#27403A] leading-snug">
                    {program.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#27403A]/75 leading-relaxed">
                    {program.summary}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E6F2DD] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedProgramModal(program)}
                    className="text-sm font-medium text-[#4B7268] hover:text-[#27403A] transition-colors cursor-pointer"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => preselectProgramForTrial(program)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-white bg-[#659287] hover:bg-[#4B7268] px-3.5 py-2 rounded-full transition-colors cursor-pointer"
                  >
                    Try Free
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5. About & Specialised Learning Spotlight */}
      <section id="specialised" className="bg-[#E6F2DD]/70 border-y border-[#B1D3B9]/60 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4B7268]">
              Compassionate Care
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#27403A]">
              Designed Around Every Learner
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white border border-[#B1D3B9] rounded-3xl p-8 sm:p-10 flex flex-col justify-between">
              <div>
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F2DD] text-[#4B7268] mb-5">
                  <Heart className="w-6 h-6" />
                </span>
                <h3 className="font-serif text-3xl font-semibold text-[#27403A]">
                  Specialised Learning Support
                </h3>
                <p className="text-sm font-medium text-[#4B7268] mt-1">
                  ADHD &amp; Learning Differences
                </p>
                <p className="mt-4 text-sm sm:text-base text-[#27403A]/80 leading-relaxed">
                  Additional attention and an engaging, personalised teaching approach for children
                  with ADHD and other learning differences. Lessons are thoughtfully adapted to
                  support learning pace, participation, and individual needs—with calm encouragement
                  and zero pressure.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-[#27403A]/85">
                  {[
                    'Shorter, interactive segments aligned with focus rhythms',
                    'Gentle positive reinforcement and visual cues',
                    'Collaborative check-ins with parents after lessons',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#659287] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => {
                  const prog =
                    initialPrograms.find((p) => p.slug === 'specialised-learning-support') ||
                    initialPrograms[0];
                  preselectProgramForTrial(prog, true);
                }}
                className="mt-8 inline-flex items-center justify-center gap-2 bg-[#4B7268] hover:bg-[#27403A] text-white text-sm font-medium px-6 py-3 rounded-full transition-colors cursor-pointer w-full sm:w-auto self-start"
              >
                Request Specialised Trial
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white border border-[#B1D3B9] rounded-3xl p-8 sm:p-10 flex flex-col justify-between">
              <div>
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F2DD] text-[#4B7268] mb-5">
                  <UserCheck className="w-6 h-6" />
                </span>
                <h3 className="font-serif text-3xl font-semibold text-[#27403A]">
                  One-to-One Online Classes
                </h3>
                <p className="text-sm font-medium text-[#4B7268] mt-1">
                  Undivided Individual Attention
                </p>
                <p className="mt-4 text-sm sm:text-base text-[#27403A]/80 leading-relaxed">
                  Every student learns in a private, distraction-free one-to-one live classroom. No
                  crowded groups, no waiting for a turn—just dedicated, consistent guidance from a
                  trusted teacher who knows your child’s goals and strengths.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-[#27403A]/85">
                  {[
                    '100% private sessions for children and adults',
                    'Flexible timings across global time zones',
                    'Direct parent-teacher communication anytime',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#659287] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => {
                  const prog =
                    initialPrograms.find((p) => p.slug === 'one-to-one-online-classes') ||
                    initialPrograms[0];
                  preselectProgramForTrial(prog, false);
                }}
                className="mt-8 inline-flex items-center justify-center gap-2 border border-[#659287] text-[#27403A] hover:bg-[#E6F2DD] text-sm font-medium px-6 py-3 rounded-full transition-colors cursor-pointer w-full sm:w-auto self-start"
              >
                Book 1-on-1 Free Trial
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Student Progress & Parental Support */}
      <section id="parent-support" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4B7268]">
              Parent Care
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#27403A]">
              Student Progress &amp; Parental Support
            </h2>
            <p className="text-sm sm:text-base text-[#27403A]/75 leading-relaxed">
              We believe parents should always feel informed, reassured, and connected to their
              child’s Quranic journey.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {[
                {
                  title: 'Regular Class Monitoring',
                  desc: 'Every session is tracked for consistency, focus, and gentle progress.',
                  icon: ShieldCheck,
                },
                {
                  title: 'Feedback & Progress Reports',
                  desc: 'Weekly summaries highlighting current Surah focus and teacher notes.',
                  icon: FileText,
                },
                {
                  title: 'Attendance Monitoring',
                  desc: 'Prompt parent notification whenever a scheduled class is missed.',
                  icon: Bell,
                },
                {
                  title: 'Parent Communication',
                  desc: 'Direct, transparent WhatsApp and email updates with the tutor.',
                  icon: MessageCircle,
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="bg-white border border-[#B1D3B9] rounded-2xl p-5 space-y-2"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#E6F2DD] text-[#4B7268]">
                      <Icon className="w-4 h-4" />
                    </span>
                    <h3 className="font-serif text-xl font-semibold text-[#27403A]">
                      {card.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#27403A]/75 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Preview Panel */}
          <div className="lg:col-span-6 bg-white border border-[#B1D3B9] rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-2 p-1 rounded-full bg-[#E6F2DD] mb-6">
              <button
                type="button"
                onClick={() => setParentTab('progress')}
                className={`flex-1 py-2.5 px-4 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                  parentTab === 'progress'
                    ? 'bg-[#4B7268] text-white'
                    : 'text-[#27403A] hover:text-[#4B7268]'
                }`}
              >
                Progress Report
              </button>
              <button
                type="button"
                onClick={() => setParentTab('attendance')}
                className={`flex-1 py-2.5 px-4 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                  parentTab === 'attendance'
                    ? 'bg-[#4B7268] text-white'
                    : 'text-[#27403A] hover:text-[#4B7268]'
                }`}
              >
                Attendance Alert
              </button>
            </div>

            {parentTab === 'progress' ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-[#E6F2DD] pb-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#4B7268] font-semibold">
                      Sample Weekly Report
                    </p>
                    <h4 className="font-serif text-2xl font-semibold text-[#27403A] mt-0.5">
                      Surah Al-Mulk — Verses 1–10
                    </h4>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#E6F2DD] text-[#4B7268] text-xs font-semibold">
                    4 / 4 Completed
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="bg-[#FAFDF8] border border-[#B1D3B9]/70 rounded-xl p-3.5">
                    <p className="text-xs text-[#4B7268]">Current Focus</p>
                    <p className="font-medium text-[#27403A] mt-1">
                      Tajweed Madd &amp; Fluency
                    </p>
                  </div>
                  <div className="bg-[#FAFDF8] border border-[#B1D3B9]/70 rounded-xl p-3.5">
                    <p className="text-xs text-[#4B7268]">Weekly Rating</p>
                    <p className="font-medium text-[#27403A] mt-1">5.0 / 5.0</p>
                  </div>
                </div>
                <div className="bg-[#E6F2DD]/60 rounded-xl p-4">
                  <p className="text-xs font-semibold text-[#4B7268] uppercase tracking-wider mb-1">
                    Teacher Note
                  </p>
                  <p className="text-sm text-[#27403A]/85 leading-relaxed">
                    “MashAllah, wonderful focus this week! Pronunciation of heavy letters improved
                    steadily. Next week we will gently review verses 1–10 before beginning verse 11.”
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-start gap-3.5 bg-[#FAFDF8] border border-[#B1D3B9] rounded-2xl p-5">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6F2DD] text-[#4B7268]">
                    <Bell className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#4B7268]">
                      Sample Missed Class Alert
                    </p>
                    <h4 className="font-serif text-xl font-semibold text-[#27403A] mt-0.5">
                      Class Attendance Notification
                    </h4>
                    <p className="text-sm text-[#27403A]/80 mt-2 leading-relaxed">
                      Assalam o Alaikum, we noticed your child missed today’s scheduled 4:30 PM
                      Quran session. Please reply on WhatsApp if you would like to arrange a
                      convenient makeup class.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-[#4B7268] px-1">
                  <span>Sent automatically via Email &amp; WhatsApp</span>
                  <span className="font-semibold text-[#27403A]">Parent Notified</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 7. Flexible Class Schedules */}
      <section id="schedules" className="bg-[#E6F2DD]/55 border-y border-[#B1D3B9]/60 py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4B7268]">
              Interactive Planner
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#27403A]">
              Flexible Class Schedules
            </h2>
            <p className="text-sm sm:text-base text-[#27403A]/75">
              Choose how often you would like to learn and pick your preferred weekdays—then apply
              them directly to your free trial booking.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { freq: 3 as const, label: '3 Classes / Week', sub: 'Gentle steady rhythm', popular: false },
              { freq: 4 as const, label: '4 Classes / Week', sub: 'Balanced progress', popular: true },
              { freq: 5 as const, label: '5 Classes / Week', sub: 'Accelerated fluency', popular: false },
            ].map((plan) => {
              const selected = scheduleFreq === plan.freq;
              return (
                <button
                  key={plan.freq}
                  type="button"
                  onClick={() => handleScheduleFreqChange(plan.freq)}
                  className={`relative text-left p-6 rounded-2xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#4B7268] text-white border-[#4B7268] shadow-md'
                      : 'bg-white text-[#27403A] border-[#B1D3B9] hover:border-[#659287]'
                  }`}
                >
                  {plan.popular && (
                    <span
                      className={`absolute top-4 right-4 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                        selected ? 'bg-[#E6F2DD] text-[#27403A]' : 'bg-[#E6F2DD] text-[#4B7268]'
                      }`}
                    >
                      Most Popular
                    </span>
                  )}
                  <p className="font-serif text-2xl font-semibold">{plan.label}</p>
                  <p
                    className={`text-sm mt-1 ${
                      selected ? 'text-[#E6F2DD]' : 'text-[#4B7268]'
                    }`}
                  >
                    {plan.sub}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="mt-8 bg-white border border-[#B1D3B9] rounded-3xl p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#4B7268]" />
                <h3 className="font-serif text-2xl font-semibold text-[#27403A]">
                  Select Your Preferred Days
                </h3>
              </div>
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full ${
                  scheduleDays.length === scheduleFreq
                    ? 'bg-[#E6F2DD] text-[#27403A]'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {scheduleDays.length} / {scheduleFreq} days selected
              </span>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
              {WEEKDAYS.map((day) => {
                const active = scheduleDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleScheduleDay(day)}
                    className={`py-3 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#659287] text-white border-[#659287]'
                        : 'bg-[#FAFDF8] text-[#27403A] border-[#B1D3B9] hover:bg-[#E6F2DD]'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="mt-7 flex flex-col sm:flex-row items-center justify-between gap-4 pt-5 border-t border-[#E6F2DD]">
              <p className="text-sm text-[#4B7268]">
                Selected: <strong className="text-[#27403A]">{scheduleDays.join(', ') || 'None'}</strong>
              </p>
              <button
                type="button"
                onClick={applyScheduleToForm}
                className="inline-flex items-center gap-2 bg-[#4B7268] hover:bg-[#27403A] text-white text-sm font-medium px-6 py-3 rounded-full transition-colors cursor-pointer w-full sm:w-auto justify-center"
              >
                Apply to Free Trial Form
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 8. 3 Days Free Trial Booking Section */}
      <section id="free-trial" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4B7268]">
            Get Started
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#27403A]">
            Book Your 3 Days Free Trial
          </h2>
          <p className="text-sm sm:text-base text-[#27403A]/75">
            Experience our calm, one-to-one teaching style first-hand—with no payment required.
          </p>
        </div>

        <div className="bg-white border border-[#B1D3B9] rounded-3xl p-6 sm:p-10 shadow-sm">
          {confirmation ? (
            <div className="text-center space-y-6 py-4">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#E6F2DD] text-[#4B7268] mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </span>
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#4B7268] font-semibold">
                  Booking Received
                </p>
                <h3 className="font-serif text-3xl sm:text-4xl font-semibold text-[#27403A] mt-1">
                  JazakAllah Khair, {confirmation.summary.parent_name}!
                </h3>
                <p className="text-sm text-[#27403A]/75 mt-2">
                  Your unique booking reference code is:
                </p>
                <p className="mt-2 inline-block px-5 py-2 rounded-full bg-[#E6F2DD] border border-[#B1D3B9] font-mono text-lg font-bold text-[#27403A]">
                  {confirmation.reference_code}
                </p>
              </div>

              <div className="max-w-lg mx-auto text-left bg-[#FAFDF8] border border-[#B1D3B9] rounded-2xl p-5 text-sm space-y-2">
                <p>
                  <span className="text-[#4B7268]">Student:</span>{' '}
                  <strong>
                    {confirmation.summary.student_name} (Age {confirmation.summary.student_age})
                  </strong>
                </p>
                <p>
                  <span className="text-[#4B7268]">Program:</span>{' '}
                  <strong>{confirmation.summary.program_title}</strong>
                </p>
                <p>
                  <span className="text-[#4B7268]">Schedule:</span>{' '}
                  <strong>
                    {confirmation.summary.weekly_frequency} classes/week (
                    {confirmation.summary.preferred_days.join(', ')})
                  </strong>
                </p>
                <p>
                  <span className="text-[#4B7268]">Time Window:</span>{' '}
                  <strong>{confirmation.summary.time_window}</strong>
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={copyBookingSummary}
                  className="inline-flex items-center justify-center gap-2 border border-[#659287] text-[#27403A] hover:bg-[#E6F2DD] px-6 py-3 rounded-full text-sm font-medium transition-colors cursor-pointer w-full sm:w-auto"
                >
                  <Copy className="w-4 h-4" />
                  Copy Booking Summary
                </button>
                <a
                  href={buildWhatsAppUrl(
                    `Assalam o Alaikum,\n\n${buildBookingSummaryText(confirmation)}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1FB858] text-white px-6 py-3 rounded-full text-sm font-medium transition-colors w-full sm:w-auto"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send via WhatsApp
                </a>
              </div>

              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="text-xs font-medium text-[#4B7268] underline underline-offset-4 cursor-pointer"
              >
                Book another trial
              </button>
            </div>
          ) : (
            <form onSubmit={handleTrialSubmit} className="space-y-6">
              {formError && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="parent-name" className="block text-sm font-medium text-[#27403A] mb-1.5">
                    Parent / Guardian Name *
                  </label>
                  <input
                    id="parent-name"
                    type="text"
                    required
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="e.g. Ayesha Khan"
                    className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#659287]"
                  />
                </div>
                <div>
                  <label htmlFor="phone-whatsapp" className="block text-sm font-medium text-[#27403A] mb-1.5">
                    WhatsApp / Phone Number *
                  </label>
                  <input
                    id="phone-whatsapp"
                    type="tel"
                    required
                    value={phoneWhatsapp}
                    onChange={(e) => setPhoneWhatsapp(e.target.value)}
                    placeholder="e.g. +92 300 1234567"
                    className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#659287]"
                  />
                </div>
                <div>
                  <label htmlFor="trial-email" className="block text-sm font-medium text-[#27403A] mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="trial-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. parent@example.com"
                    className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#659287]"
                  />
                </div>
                <div>
                  <label htmlFor="student-name" className="block text-sm font-medium text-[#27403A] mb-1.5">
                    Student Name *
                  </label>
                  <input
                    id="student-name"
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Ibrahim"
                    className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#659287]"
                  />
                </div>
                <div>
                  <label htmlFor="student-age" className="block text-sm font-medium text-[#27403A] mb-1.5">
                    Student Age (4–80) *
                  </label>
                  <input
                    id="student-age"
                    type="number"
                    min={4}
                    max={80}
                    required
                    value={studentAge}
                    onChange={(e) => setStudentAge(e.target.value)}
                    className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#659287]"
                  />
                </div>
                <div>
                  <label htmlFor="program-select" className="block text-sm font-medium text-[#27403A] mb-1.5">
                    Learning Program *
                  </label>
                  <select
                    id="program-select"
                    value={selectedProgramId}
                    onChange={(e) => setSelectedProgramId(e.target.value)}
                    className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#659287]"
                  >
                    {initialPrograms.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="weekly-freq" className="block text-sm font-medium text-[#27403A] mb-1.5">
                    Weekly Schedule *
                  </label>
                  <select
                    id="weekly-freq"
                    value={trialFreq}
                    onChange={(e) => setTrialFreq(Number(e.target.value) as 3 | 4 | 5)}
                    className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#659287]"
                  >
                    <option value={3}>3 Classes / Week</option>
                    <option value={4}>4 Classes / Week (Most Popular)</option>
                    <option value={5}>5 Classes / Week</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="time-window" className="block text-sm font-medium text-[#27403A] mb-1.5">
                  Preferred Time Window *
                </label>
                <select
                  id="time-window"
                  value={timeWindow}
                  onChange={(e) => setTimeWindow(e.target.value)}
                  className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#659287]"
                >
                  {TIME_WINDOWS.map((tw) => (
                    <option key={tw} value={tw}>
                      {tw}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-sm font-medium text-[#27403A] mb-2">
                  Preferred Days (synced from schedule builder) *
                </span>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAYS.map((day) => {
                    const active = trialDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleTrialDay(day)}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#659287] text-white border-[#659287]'
                            : 'bg-[#FAFDF8] text-[#27403A] border-[#B1D3B9] hover:bg-[#E6F2DD]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-start gap-3 p-4 rounded-xl bg-[#E6F2DD]/60 border border-[#B1D3B9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={adhdSupport}
                  onChange={(e) => setAdhdSupport(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#4B7268]"
                />
                <span className="text-sm text-[#27403A]">
                  <strong>Specialised Learning Support:</strong> Please provide ADHD-friendly /
                  individualised pacing for this student.
                </span>
              </label>

              <div>
                <label htmlFor="trial-notes" className="block text-sm font-medium text-[#27403A] mb-1.5">
                  Notes (Optional)
                </label>
                <textarea
                  id="trial-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share any current reading level, time zone, or learning goals..."
                  className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#659287]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#4B7268] hover:bg-[#27403A] disabled:opacity-60 text-white font-medium py-3.5 rounded-full transition-colors cursor-pointer"
              >
                {submitting ? 'Submitting Your Request...' : 'Confirm 3 Days Free Trial'}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Testimonials Strip */}
      {initialTestimonials.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {initialTestimonials.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#B1D3B9] rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#659287] mb-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-[#27403A]/85 leading-relaxed">“{item.comment}”</p>
                </div>
                <div className="mt-5 pt-3 border-t border-[#E6F2DD] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#27403A]">{item.parent_name}</span>
                  <span className="text-[#4B7268]">{item.country}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 9. FAQ Accordion */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <div className="text-center space-y-3 mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4B7268]">
            Questions &amp; Answers
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#27403A]">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {initialFaqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div
                key={faq.id}
                className="bg-white border border-[#B1D3B9] rounded-2xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                  className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left cursor-pointer"
                >
                  <span className="font-serif text-xl font-semibold text-[#27403A]">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 text-[#4B7268] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-[#27403A]/80 leading-relaxed border-t border-[#E6F2DD] pt-4">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 10. Footer */}
      <footer className="bg-[#659287] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <BrandLogo variant="dark" />
            <p className="text-sm text-[#E6F2DD] leading-relaxed max-w-sm">
              Dedicated one-to-one online Quran &amp; Islamic Studies academy nurturing confident
              recitation, meaningful understanding, and compassionate support for every learner.
            </p>
          </div>
          <div className="md:col-span-3 space-y-3">
            <h4 className="font-serif text-xl font-semibold">Quick Links</h4>
            <ul className="space-y-2 text-sm text-[#E6F2DD]">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection(link.href);
                    }}
                    className="hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <Link href="/parents" className="hover:text-white transition-colors">
                  Parent Portal
                </Link>
              </li>
            </ul>
          </div>
          <div className="md:col-span-4 space-y-4">
            <h4 className="font-serif text-xl font-semibold">Start Your Journey</h4>
            <p className="text-sm text-[#E6F2DD]">
              Book three complimentary one-to-one trial classes with no obligation.
            </p>
            <button
              type="button"
              onClick={() => scrollToSection('free-trial')}
              className="inline-flex items-center gap-2 bg-[#4B7268] hover:bg-[#27403A] text-white text-sm font-medium px-6 py-3 rounded-full transition-colors cursor-pointer"
            >
              Book 3 Days Free Trial
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="border-t border-white/15 py-5 text-center text-xs text-[#E6F2DD]">
          © 2026 Binte Rashida Quran Academy. All rights reserved.
        </div>
      </footer>

      {/* Program Detail Modal */}
      {selectedProgramModal && (
        <div
          className="fixed inset-0 z-50 bg-[#27403A]/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedProgramModal(null)}
        >
          <div
            className="bg-white border border-[#B1D3B9] rounded-3xl max-w-lg w-full p-7 sm:p-8 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#E6F2DD] text-[#4B7268]">
                  {selectedProgramModal.category}
                </span>
                <h3 className="font-serif text-3xl font-semibold text-[#27403A] mt-3">
                  {selectedProgramModal.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSelectedProgramModal(null)}
                className="p-2 rounded-full border border-[#B1D3B9] text-[#27403A] hover:bg-[#E6F2DD]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#27403A]/80 leading-relaxed">
              {selectedProgramModal.summary}
            </p>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#4B7268] mb-3">
                Curriculum Highlights
              </h4>
              <ul className="space-y-2.5 text-sm text-[#27403A]">
                {selectedProgramModal.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#659287] shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => preselectProgramForTrial(selectedProgramModal)}
              className="w-full bg-[#4B7268] hover:bg-[#27403A] text-white font-medium py-3 rounded-full transition-colors cursor-pointer"
            >
              Book 3 Days Free Trial for This Program
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification (positioned ABOVE floating WhatsApp button) */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-24 right-5 z-50 bg-[#27403A] text-white text-sm px-5 py-3 rounded-2xl shadow-lg border border-[#B1D3B9]/30 max-w-xs"
        >
          {toast}
        </div>
      )}

      {/* Fixed Bottom-Right Floating WhatsApp Button */}
      <a
        href={DEFAULT_WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white shadow-xl transition-transform hover:scale-105"
      >
        <MessageCircle className="w-7 h-7" />
      </a>
    </div>
  );
}
