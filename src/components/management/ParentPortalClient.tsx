'use client';

import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  LogOut,
  Megaphone,
  Upload,
  Video,
  Wallet,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface StudentRow {
  id: string;
  full_name: string;
  course_level: string;
  timezone: string;
}

interface LessonRow {
  id: string;
  class_date: string;
  sabaq: string | null;
  sabqi: string | null;
  manzil: string | null;
  teacher_remarks: string | null;
  meeting_link: string | null;
}

interface InvoiceRow {
  id: string;
  invoice_number: string;
  billing_month: string;
  total_amount: number;
  currency: string;
  status: string;
  receipt_status: string;
}

interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  created_at: string;
}

export function ParentPortalClient() {
  const [userId, setUserId] = useState<string>('');
  const [profileId, setProfileId] = useState<string>('');
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  async function loadPortalData() {
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      window.location.href = '/login';
      return;
    }

    setProfileId(user.id);
    const [profRes, stuRes, lesRes, invRes, annRes] = await Promise.all([
      supabase.from('profiles').select('user_id').eq('id', user.id).single(),
      supabase.from('students').select('id, full_name, course_level, timezone').eq('parent_profile_id', user.id).eq('is_archived', false),
      supabase.from('lesson_logs').select('id, class_date, sabaq, sabqi, manzil, teacher_remarks, meeting_link').order('class_date', { ascending: false }).limit(20),
      supabase.from('invoices').select('id, invoice_number, billing_month, total_amount, currency, status, receipt_status').eq('parent_profile_id', user.id).eq('is_archived', false).order('created_at', { ascending: false }),
      supabase.from('announcements').select('id, title, body, created_at').eq('is_archived', false).order('created_at', { ascending: false }).limit(10),
    ]);

    if (profRes.data) setUserId(profRes.data.user_id);
    if (stuRes.data) setStudents(stuRes.data as StudentRow[]);
    if (lesRes.data) setLessons(lesRes.data as LessonRow[]);
    if (invRes.data) setInvoices(invRes.data as InvoiceRow[]);
    if (annRes.data) setAnnouncements(annRes.data as AnnouncementRow[]);
    setLoading(false);
  }

  useEffect(() => {
    loadPortalData();
  }, []);

  async function handleReceiptUpload(invoiceId: string, file: File) {
    const supabase = createClient();
    const path = `${profileId}/${invoiceId}-${Date.now()}-${file.name}`;
    const { error: uploadErr } = await supabase.storage
      .from('payment-receipts')
      .upload(path, file, { upsert: true });

    if (uploadErr) {
      setNotice(`Upload failed: ${uploadErr.message}`);
      return;
    }

    await supabase
      .from('invoices')
      .update({ receipt_path: path, receipt_status: 'Pending' })
      .eq('id', invoiceId);

    setNotice('Receipt uploaded successfully and submitted for review.');
    await loadPortalData();
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = '/login';
  }

  const nextMeetingLink = lessons.find((l) => l.meeting_link)?.meeting_link;

  return (
    <div className="min-h-screen bg-[#080C14] text-slate-100">
      <header className="border-b border-slate-800 bg-[#0A0D14] sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-white">Parental Portal</p>
            {userId && <p className="text-[11px] font-mono text-[#10B981]">{userId}</p>}
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-slate-800 text-slate-300 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {notice && (
          <div className="p-3 rounded-lg bg-[#0F766E]/20 border border-[#10B981]/40 text-[#10B981] text-sm">
            {notice}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-400 text-center py-12">Loading...</p>
        ) : (
          <>
            {/* Overview & One-Tap Join Class */}
            <section className="bg-[#0A0D14] border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#10B981]" />
                  Linked Students
                </h2>
                <span className="text-xs px-2.5 py-0.5 rounded bg-[#0F766E]/25 text-[#10B981] border border-[#10B981]/30">
                  Active
                </span>
              </div>

              {students.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No students linked to this account yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {students.map((s) => (
                    <div key={s.id} className="border border-slate-800 rounded-lg p-3 bg-[#080C14]">
                      <p className="text-sm font-semibold text-white">{s.full_name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {s.course_level} · {s.timezone}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {nextMeetingLink && (
                <a
                  href={nextMeetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full bg-[#10B981] hover:bg-[#0F766E] text-[#080C14] font-semibold text-sm py-2.5 rounded-lg"
                >
                  <Video className="w-4 h-4" />
                  Join Class
                </a>
              )}
            </section>

            {/* Daily Lesson Log (Sabaq / Sabqi / Manzil) */}
            <section className="bg-[#0A0D14] border border-slate-800 rounded-xl p-5 space-y-4">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#10B981]" />
                Daily Lesson Log
              </h2>
              {lessons.length === 0 ? (
                <p className="text-sm text-slate-400">No lesson logs recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {lessons.map((l) => (
                    <div key={l.id} className="border border-slate-800 rounded-lg p-4 bg-[#080C14] space-y-1.5">
                      <p className="text-xs font-mono text-[#10B981]">{l.class_date}</p>
                      <p className="text-sm text-slate-200">
                        <strong className="text-white">Sabaq:</strong> {l.sabaq || '—'}
                      </p>
                      <p className="text-sm text-slate-200">
                        <strong className="text-white">Sabqi:</strong> {l.sabqi || '—'}
                      </p>
                      <p className="text-sm text-slate-200">
                        <strong className="text-white">Manzil:</strong> {l.manzil || '—'}
                      </p>
                      {l.teacher_remarks && (
                        <p className="text-xs text-slate-400 pt-1">{l.teacher_remarks}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Fees & Receipt Upload */}
            <section className="bg-[#0A0D14] border border-slate-800 rounded-xl p-5 space-y-4">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Wallet className="w-4 h-4 text-[#10B981]" />
                Fees &amp; Receipts
              </h2>
              {invoices.length === 0 ? (
                <p className="text-sm text-slate-400">No invoices available yet.</p>
              ) : (
                <div className="space-y-3">
                  {invoices.map((inv) => (
                    <div key={inv.id} className="border border-slate-800 rounded-lg p-4 bg-[#080C14] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs text-[#10B981]">{inv.invoice_number}</p>
                        <p className="text-sm font-medium text-white mt-0.5">
                          {inv.billing_month} · {inv.currency} {inv.total_amount}
                        </p>
                        <p className="text-xs text-slate-400">
                          Status: {inv.status} · Receipt: {inv.receipt_status}
                        </p>
                      </div>
                      {inv.status !== 'Paid' && (
                        <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#10B981]/50 text-[#10B981] text-xs font-medium cursor-pointer hover:bg-[#0F766E]/20">
                          <Upload className="w-3.5 h-3.5" />
                          Upload Receipt
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleReceiptUpload(inv.id, file);
                            }}
                          />
                        </label>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Announcements */}
            <section className="bg-[#0A0D14] border border-slate-800 rounded-xl p-5 space-y-3">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#10B981]" />
                Announcements
              </h2>
              {announcements.length === 0 ? (
                <p className="text-sm text-slate-400">No announcements at this time.</p>
              ) : (
                announcements.map((a) => (
                  <div key={a.id} className="border border-slate-800 rounded-lg p-3 bg-[#080C14]">
                    <p className="text-sm font-semibold text-white">{a.title}</p>
                    <p className="text-xs text-slate-400 mt-1">{a.body}</p>
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
