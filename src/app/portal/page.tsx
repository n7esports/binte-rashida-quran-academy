import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  MessageCircle,
  Star,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { buildWhatsAppUrl } from '@/lib/data';

export default function ParentPortalPage() {
  const attendanceHistory = [
    { date: 'Thu, Dec 24', status: 'Present', note: 'On time · Great focus' },
    { date: 'Tue, Dec 22', status: 'Present', note: 'Completed Tajweed revision' },
    { date: 'Mon, Dec 21', status: 'Present', note: 'New lesson started calmly' },
    { date: 'Fri, Dec 18', status: 'Excused', note: 'Parent notified in advance' },
  ];

  const weeklyReports = [
    {
      week: 'Week of Dec 21, 2026',
      focus: 'Surah Al-Mulk — Verses 1–10',
      completed: '3 / 4 classes',
      rating: '5.0 / 5',
      note: 'MashAllah, steady improvement in articulation of heavy letters. Very engaged during the shorter practice segments.',
    },
    {
      week: 'Week of Dec 14, 2026',
      focus: 'Noorani Qaida — Madd Rules',
      completed: '4 / 4 classes',
      rating: '4.9 / 5',
      note: 'Consistent weekly rhythm! Next week we will gently revise Madd before moving ahead.',
    },
  ];

  return (
    <div className="min-h-screen dot-pattern-surface text-[#27403A]">
      <header className="bg-[#FAFDF8]/95 backdrop-blur-md border-b border-[#B1D3B9] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:opacity-85 transition-opacity">
              <BrandLogo variant="light" />
            </Link>
            <span className="hidden sm:inline-block text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[#E6F2DD] text-[#4B7268] border border-[#B1D3B9]">
              Parent Portal
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="text-sm font-medium text-[#4B7268] hover:text-[#27403A]"
            >
              Admin
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full border border-[#B1D3B9] hover:bg-[#E6F2DD]"
            >
              <ArrowLeft className="w-4 h-4" />
              Website
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <section className="bg-white border border-[#B1D3B9] rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#4B7268]">
              Linked Student Overview
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#27403A] mt-1">
              Ibrahim Siddiqui
            </h1>
            <p className="text-sm text-[#4B7268] mt-1">
              Quran Reading with Tajweed · Age 9 · Specialised Support Enabled
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E6F2DD] text-[#27403A] font-medium">
                <Calendar className="w-3.5 h-3.5 text-[#4B7268]" />
                Mon, Tue, Thu, Fri (4x/week)
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E6F2DD] text-[#27403A] font-medium">
                <Clock className="w-3.5 h-3.5 text-[#4B7268]" />
                Evening (4 PM – 8 PM)
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <a
              href={buildWhatsAppUrl(
                'Assalam o Alaikum, I would like to request a schedule adjustment for my child at Binte Rashida Quran Academy.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1FB858] text-white text-sm font-medium px-5 py-3 rounded-full transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Message on WhatsApp
            </a>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Weekly Progress Reports */}
          <section className="lg:col-span-7 bg-white border border-[#B1D3B9] rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#4B7268]" />
              <h2 className="font-serif text-3xl font-semibold">Weekly Progress Reports</h2>
            </div>
            <div className="space-y-4">
              {weeklyReports.map((r) => (
                <article
                  key={r.week}
                  className="bg-[#FAFDF8] border border-[#B1D3B9] rounded-2xl p-5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#4B7268]">
                      {r.week}
                    </p>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2.5 py-1 rounded-full bg-[#E6F2DD] text-[#27403A] font-semibold">
                        {r.completed}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#4B7268]">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {r.rating}
                      </span>
                    </div>
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-[#27403A]">{r.focus}</h3>
                  <p className="text-sm text-[#27403A]/80 leading-relaxed">“{r.note}”</p>
                </article>
              ))}
            </div>
          </section>

          {/* Attendance History */}
          <section className="lg:col-span-5 bg-white border border-[#B1D3B9] rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#4B7268]" />
              <h2 className="font-serif text-3xl font-semibold">Attendance History</h2>
            </div>
            <div className="space-y-3">
              {attendanceHistory.map((item) => (
                <div
                  key={item.date}
                  className="flex items-center justify-between gap-3 border border-[#B1D3B9]/80 rounded-2xl p-4 bg-[#FAFDF8]"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#27403A]">{item.date}</p>
                    <p className="text-xs text-[#4B7268] mt-0.5">{item.note}</p>
                  </div>
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full ${
                      item.status === 'Present'
                        ? 'bg-[#E6F2DD] text-[#27403A]'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
