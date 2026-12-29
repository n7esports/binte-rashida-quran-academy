'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  LogOut,
  Mail,
  MessageCircle,
  Star,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { LoginGate } from '@/components/LoginGate';
import { FALLBACK_PROGRAMS, FALLBACK_TESTIMONIALS, buildWhatsAppUrl } from '@/lib/data';
import { sendEmailJsNotification } from '@/lib/emailjs';
import type { AttendanceStatus, TrialStatus } from '@/lib/types';

type Tab = 'trials' | 'students' | 'attendance' | 'reports' | 'parents' | 'programs';

interface DemoTrial {
  id: string;
  reference_code: string;
  parent_name: string;
  contact_info: string;
  student_name: string;
  student_age: number;
  program_title: string;
  weekly_frequency: 3 | 4 | 5;
  preferred_days: string[];
  time_window: string;
  adhd_support_requested: boolean;
  status: TrialStatus;
}

interface DemoStudent {
  id: string;
  full_name: string;
  age: number;
  program_title: string;
  weekly_frequency: 3 | 4 | 5;
  preferred_days: string[];
  time_window: string;
  adhd_support_notes: string | null;
  attendance_status?: AttendanceStatus;
  parent_notified?: boolean;
}

interface ParentAccount {
  id: string;
  username: string;
  full_name: string;
  email: string | null;
  phone_whatsapp: string | null;
  student_name: string | null;
  is_active: boolean;
  created_at: string;
}

const INITIAL_TRIALS: DemoTrial[] = [
  {
    id: '00000000-0000-0000-0000-000000000101',
    reference_code: 'BRQA-4K8M2P',
    parent_name: 'Fatima Zahra',
    contact_info: '+44 7700 900123 | fatima@example.com',
    student_name: 'Zainab',
    student_age: 7,
    program_title: 'Specialised Learning Support',
    weekly_frequency: 4,
    preferred_days: ['Mon', 'Tue', 'Thu', 'Fri'],
    time_window: 'Evening (4 PM – 8 PM)',
    adhd_support_requested: true,
    status: 'pending',
  },
  {
    id: '00000000-0000-0000-0000-000000000102',
    reference_code: 'BRQA-7N2Q9R',
    parent_name: 'Bilal Ahmed',
    contact_info: '+92 300 5550192 | bilal@example.com',
    student_name: 'Rayyan',
    student_age: 10,
    program_title: 'Quran Reading with Tajweed',
    weekly_frequency: 5,
    preferred_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    time_window: 'Afternoon (12 PM – 4 PM)',
    adhd_support_requested: false,
    status: 'scheduled',
  },
];

const INITIAL_STUDENTS: DemoStudent[] = [
  {
    id: '00000000-0000-0000-0000-000000000201',
    full_name: 'Ibrahim Siddiqui',
    age: 9,
    program_title: 'Quran Reading with Tajweed',
    weekly_frequency: 4,
    preferred_days: ['Mon', 'Tue', 'Thu', 'Fri'],
    time_window: 'Evening (4 PM – 8 PM)',
    adhd_support_notes: 'Short 10-minute focus segments with gentle praise.',
    attendance_status: 'present',
    parent_notified: false,
  },
  {
    id: '00000000-0000-0000-0000-000000000202',
    full_name: 'Amina Rehman',
    age: 12,
    program_title: 'Hifz-ul-Quran',
    weekly_frequency: 5,
    preferred_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    time_window: 'Afternoon (12 PM – 4 PM)',
    adhd_support_notes: null,
    attendance_status: 'present',
    parent_notified: false,
  },
];

export default function AdminDashboardPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('trials');
  const [trialFilter, setTrialFilter] = useState<'all' | TrialStatus>('all');
  const [trials, setTrials] = useState<DemoTrial[]>(INITIAL_TRIALS);
  const [students, setStudents] = useState<DemoStudent[]>(INITIAL_STUDENTS);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Parent profiles state
  const [parents, setParents] = useState<ParentAccount[]>([]);
  const [pFullName, setPFullName] = useState('');
  const [pUsername, setPUsername] = useState('');
  const [pPassword, setPPassword] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pStudent, setPStudent] = useState('');
  const [pSubmitting, setPSubmitting] = useState(false);

  // Progress report quick publisher state
  const [reportStudentId, setReportStudentId] = useState(INITIAL_STUDENTS[0].id);
  const [reportFocus, setReportFocus] = useState('Surah Al-Mulk — Verses 1–10');
  const [reportCompleted, setReportCompleted] = useState('4');
  const [reportNote, setReportNote] = useState(
    'MashAllah, steady pronunciation improvement and calm focus throughout the week.'
  );
  const [publishedReports, setPublishedReports] = useState<
    Array<{ id: string; student: string; focus: string; completed: number; note: string }>
  >([
    {
      id: 'rep-1',
      student: 'Ibrahim Siddiqui',
      focus: 'Noorani Qaida — Lesson 6',
      completed: 4,
      note: 'Great effort recognising heavy letters with clear Makharij.',
    },
  ]);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => setAuthenticated(Boolean(d.authenticated && d.role === 'admin')))
      .catch(() => setAuthenticated(false))
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    fetch('/api/admin/parents')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.parents)) setParents(d.parents);
      })
      .catch(() => {});
  }, [authenticated]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthenticated(false);
  }

  function notify(msg: string) {
    setErrorBanner(null);
    setNotice(msg);
    setTimeout(() => setNotice(null), 5000);
  }

  function showError(msg: string) {
    setNotice(null);
    setErrorBanner(msg);
    setTimeout(() => setErrorBanner(null), 7000);
  }

  async function sendAutomatedEmail(payload: Record<string, string | number>, label: string) {
    const res = await sendEmailJsNotification(payload);
    if (res.ok) {
      notify(`Automated email sent: ${label}`);
    } else {
      showError(res.error || 'Could not send automated email.');
    }
  }

  async function createParentProfile(e: React.FormEvent) {
    e.preventDefault();
    setPSubmitting(true);
    try {
      const res = await fetch('/api/admin/parents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: pFullName,
          username: pUsername,
          password: pPassword,
          email: pEmail,
          phone_whatsapp: pPhone,
          student_name: pStudent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showError(data.error || 'Failed to create parent profile.');
        return;
      }
      setParents((prev) => [data.parent, ...prev]);
      setPFullName('');
      setPUsername('');
      setPPassword('');
      setPEmail('');
      setPPhone('');
      setPStudent('');
      notify(`Parent profile created for "${data.parent.username}".`);
    } catch {
      showError('Network error while creating parent profile.');
    } finally {
      setPSubmitting(false);
    }
  }

  async function deleteParentProfile(parent: ParentAccount) {
    try {
      const res = await fetch(`/api/admin/parents?id=${encodeURIComponent(parent.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const d = await res.json();
        showError(d.error || 'Failed to delete parent profile.');
        return;
      }
      setParents((prev) => prev.filter((p) => p.id !== parent.id));
      notify(`Deleted parent profile "${parent.username}".`);
    } catch {
      showError('Network error while deleting parent profile.');
    }
  }

  function convertTrialToStudent(trial: DemoTrial) {
    setTrials((prev) =>
      prev.map((t) => (t.id === trial.id ? { ...t, status: 'enrolled' } : t))
    );
    const newStudent: DemoStudent = {
      id: `stu-${Date.now()}`,
      full_name: trial.student_name,
      age: trial.student_age,
      program_title: trial.program_title,
      weekly_frequency: trial.weekly_frequency,
      preferred_days: trial.preferred_days,
      time_window: trial.time_window,
      adhd_support_notes: trial.adhd_support_requested
        ? 'Specialised ADHD / individual pacing requested during trial.'
        : null,
      attendance_status: 'present',
      parent_notified: false,
    };
    setStudents((prev) => [newStudent, ...prev]);
    notify(`${trial.student_name} converted to an active student record.`);
  }

  async function markAttendance(student: DemoStudent, status: AttendanceStatus) {
    const isAbsent = status === 'absent';
    setStudents((prev) =>
      prev.map((s) =>
        s.id === student.id
          ? { ...s, attendance_status: status, parent_notified: isAbsent ? true : s.parent_notified }
          : s
      )
    );

    try {
      await fetch('/api/admin/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id: student.id.startsWith('0000')
            ? student.id
            : '00000000-0000-0000-0000-000000000201',
          student_name: student.full_name,
          class_date: new Date().toISOString().slice(0, 10),
          status,
        }),
      });
    } catch {
      // Keep UI responsive
    }

    if (isAbsent) {
      await sendAutomatedEmail(
        {
          name: student.full_name,
          time: new Date().toLocaleString(),
          email: 'binterashidaonlinequrantuter@gmail.com',
          reference_code: 'ATTENDANCE-ALERT',
          parent_name: 'Parent',
          contact_info: 'Academy Attendance Alert',
          student_name: student.full_name,
          student_age: student.age,
          program_title: student.program_title,
          weekly_frequency: student.weekly_frequency,
          preferred_days: student.preferred_days.join(', '),
          time_window: student.time_window,
          adhd_support: student.adhd_support_notes || 'Standard',
          notes: `${student.full_name} was marked ABSENT on ${new Date().toLocaleDateString()}.`,
        },
        `Absence alert for ${student.full_name}`
      );
    } else {
      notify(`Attendance updated: ${student.full_name} marked ${status}.`);
    }
  }

  function publishReport(e: React.FormEvent) {
    e.preventDefault();
    const stu = students.find((s) => s.id === reportStudentId);
    if (!stu) return;
    setPublishedReports((prev) => [
      {
        id: `rep-${Date.now()}`,
        student: stu.full_name,
        focus: reportFocus,
        completed: Number(reportCompleted),
        note: reportNote,
      },
      ...prev,
    ]);
    notify(`Weekly progress report published for ${stu.full_name}.`);
  }

  const filteredTrials =
    trialFilter === 'all' ? trials : trials.filter((t) => t.status === trialFilter);
  const pendingCount = trials.filter((t) => t.status === 'pending').length;

  if (!authChecked) {
    return (
      <div className="min-h-screen dot-pattern-surface flex items-center justify-center text-sm text-[#4B7268]">
        Loading...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <LoginGate
        role="admin"
        title="Admin Login"
        subtitle="Sign in with your Admin username and password to manage trials, students, attendance, and parent accounts."
        onSuccess={() => setAuthenticated(true)}
      />
    );
  }

  return (
    <div className="min-h-screen dot-pattern-surface text-[#27403A]">
      <header className="bg-[#FAFDF8]/95 backdrop-blur-md border-b border-[#B1D3B9] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:opacity-85 transition-opacity">
              <BrandLogo variant="light" />
            </Link>
            <span className="hidden sm:inline-block text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[#E6F2DD] text-[#4B7268] border border-[#B1D3B9]">
              Admin &amp; Teacher Dashboard
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/parents"
              className="text-sm font-medium text-[#4B7268] hover:text-[#27403A]"
            >
              Parents
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full border border-[#B1D3B9] hover:bg-[#E6F2DD]"
            >
              <ArrowLeft className="w-4 h-4" />
              Website
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full bg-[#4B7268] text-white hover:bg-[#27403A] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {notice && (
          <div className="p-4 rounded-2xl bg-[#4B7268] text-white text-sm flex items-center gap-2 shadow-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}
        {errorBanner && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm">
            {errorBanner}
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { label: 'Pending Trial Requests', value: String(pendingCount), icon: Calendar },
            { label: 'Active Students', value: String(students.length), icon: Users },
            { label: 'Parent Accounts', value: String(parents.length), icon: ClipboardCheck },
            { label: 'Average Parent Rating', value: '4.9 / 5', icon: Star },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="bg-white border border-[#B1D3B9] rounded-2xl p-6 flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-medium text-[#4B7268]">{kpi.label}</p>
                  <p className="font-serif text-3xl font-semibold text-[#27403A] mt-1">
                    {kpi.value}
                  </p>
                </div>
                <span className="h-11 w-11 rounded-xl bg-[#E6F2DD] text-[#4B7268] inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
              </div>
            );
          })}
        </section>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'trials' as Tab, label: 'Trial Requests', icon: Calendar },
            { id: 'students' as Tab, label: 'Student Roster', icon: Users },
            { id: 'attendance' as Tab, label: 'Attendance Tracker', icon: Bell },
            { id: 'reports' as Tab, label: 'Progress Reports', icon: FileText },
            { id: 'parents' as Tab, label: 'Parent Profiles', icon: UserPlus },
            { id: 'programs' as Tab, label: 'Programs & Reviews', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#4B7268] text-white border-[#4B7268]'
                    : 'bg-white text-[#27403A] border-[#B1D3B9] hover:bg-[#E6F2DD]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Trial Requests Manager */}
        {activeTab === 'trials' && (
          <section className="bg-white border border-[#B1D3B9] rounded-3xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-serif text-3xl font-semibold">Trial Requests</h2>
              <div className="flex flex-wrap gap-2">
                {(['all', 'pending', 'scheduled', 'enrolled'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setTrialFilter(status)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize border cursor-pointer ${
                      trialFilter === status
                        ? 'bg-[#659287] text-white border-[#659287]'
                        : 'bg-[#FAFDF8] text-[#27403A] border-[#B1D3B9]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filteredTrials.map((trial) => (
                <div
                  key={trial.id}
                  className="border border-[#B1D3B9] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#FAFDF8]"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-[#E6F2DD] text-[#27403A]">
                        {trial.reference_code}
                      </span>
                      <span className="text-xs font-semibold capitalize px-2.5 py-1 rounded-full border border-[#B1D3B9] text-[#4B7268]">
                        {trial.status}
                      </span>
                      {trial.adhd_support_requested && (
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#4B7268] text-white">
                          ADHD Support
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-2xl font-semibold">
                      {trial.student_name} (Age {trial.student_age}) — {trial.program_title}
                    </h3>
                    <p className="text-sm text-[#4B7268]">
                      Parent: <strong className="text-[#27403A]">{trial.parent_name}</strong> ({trial.contact_info}) ·{' '}
                      {trial.weekly_frequency}x/week ({trial.preferred_days.join(', ')}) · {trial.time_window}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        sendAutomatedEmail(
                          {
                            name: trial.parent_name,
                            time: new Date().toLocaleString(),
                            email: 'binterashidaonlinequrantuter@gmail.com',
                            reference_code: trial.reference_code,
                            parent_name: trial.parent_name,
                            contact_info: trial.contact_info,
                            student_name: trial.student_name,
                            student_age: trial.student_age,
                            program_title: trial.program_title,
                            weekly_frequency: trial.weekly_frequency,
                            preferred_days: trial.preferred_days.join(', '),
                            time_window: trial.time_window,
                            adhd_support: trial.adhd_support_requested ? 'Yes' : 'No',
                            notes: 'Sent from Admin Dashboard',
                          },
                          `Trial update for ${trial.student_name}`
                        )
                      }
                      className="inline-flex items-center gap-1.5 border border-[#659287] text-[#27403A] hover:bg-[#E6F2DD] text-xs font-semibold px-4 py-2.5 rounded-full cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Send Email
                    </button>
                    <a
                      href={buildWhatsAppUrl(
                        `Assalam o Alaikum ${trial.parent_name}, regarding your trial booking ${trial.reference_code} for ${trial.student_name} at Binte Rashida Quran Academy.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 bg-[#25D366] hover:bg-[#1FB858] text-white text-xs font-semibold px-4 py-2.5 rounded-full"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                    {trial.status !== 'enrolled' && (
                      <button
                        type="button"
                        onClick={() => convertTrialToStudent(trial)}
                        className="inline-flex items-center gap-1.5 bg-[#4B7268] hover:bg-[#27403A] text-white text-xs font-semibold px-4 py-2.5 rounded-full cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Convert to Student
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Parent Profiles Manager */}
        {activeTab === 'parents' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={createParentProfile}
              className="lg:col-span-5 bg-white border border-[#B1D3B9] rounded-3xl p-6 space-y-4"
            >
              <div>
                <h2 className="font-serif text-3xl font-semibold">Create Parent Profile</h2>
                <p className="text-xs text-[#4B7268] mt-1">
                  Parents sign in at <strong>/parents</strong> using this username &amp; password.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B7268] mb-1">Full Name *</label>
                <input
                  required
                  value={pFullName}
                  onChange={(e) => setPFullName(e.target.value)}
                  placeholder="e.g. Ayesha Khan"
                  className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B7268] mb-1">Username *</label>
                <input
                  required
                  value={pUsername}
                  onChange={(e) => setPUsername(e.target.value)}
                  placeholder="e.g. ayesha_khan"
                  className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B7268] mb-1">Password *</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={pPassword}
                  onChange={(e) => setPPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4B7268] mb-1">Email</label>
                  <input
                    type="email"
                    value={pEmail}
                    onChange={(e) => setPEmail(e.target.value)}
                    placeholder="parent@example.com"
                    className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4B7268] mb-1">WhatsApp</label>
                  <input
                    type="tel"
                    value={pPhone}
                    onChange={(e) => setPPhone(e.target.value)}
                    placeholder="+92 300..."
                    className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B7268] mb-1">Linked Student Name</label>
                <input
                  value={pStudent}
                  onChange={(e) => setPStudent(e.target.value)}
                  placeholder="e.g. Ibrahim"
                  className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={pSubmitting}
                className="w-full bg-[#4B7268] hover:bg-[#27403A] disabled:opacity-60 text-white text-sm font-medium py-3 rounded-full cursor-pointer"
              >
                {pSubmitting ? 'Creating...' : 'Create Parent Account'}
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-[#B1D3B9] rounded-3xl p-6 space-y-4">
              <h2 className="font-serif text-3xl font-semibold">
                Parent Accounts ({parents.length})
              </h2>
              {parents.length === 0 ? (
                <p className="text-sm text-[#4B7268]">
                  No parent profiles created yet. Use the form on the left to add one.
                </p>
              ) : (
                <div className="space-y-3">
                  {parents.map((p) => (
                    <div
                      key={p.id}
                      className="border border-[#B1D3B9] rounded-2xl p-4 bg-[#FAFDF8] flex items-center justify-between gap-4"
                    >
                      <div className="space-y-0.5">
                        <p className="font-serif text-xl font-semibold text-[#27403A]">
                          {p.full_name}
                        </p>
                        <p className="text-xs text-[#4B7268]">
                          Username: <strong className="text-[#27403A]">{p.username}</strong>
                          {p.student_name ? ` · Student: ${p.student_name}` : ''}
                        </p>
                        {(p.email || p.phone_whatsapp) && (
                          <p className="text-xs text-[#4B7268]">
                            {[p.phone_whatsapp, p.email].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteParentProfile(p)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Student Roster */}
        {activeTab === 'students' && (
          <section className="bg-white border border-[#B1D3B9] rounded-3xl p-6 space-y-5">
            <h2 className="font-serif text-3xl font-semibold">Student Roster</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {students.map((s) => (
                <div key={s.id} className="border border-[#B1D3B9] rounded-2xl p-5 bg-[#FAFDF8] space-y-2">
                  <h3 className="font-serif text-2xl font-semibold">
                    {s.full_name}{' '}
                    <span className="text-base font-sans font-normal text-[#4B7268]">
                      (Age {s.age})
                    </span>
                  </h3>
                  <p className="text-sm text-[#4B7268]">{s.program_title}</p>
                  <p className="text-xs text-[#27403A]">
                    {s.weekly_frequency} classes/week ({s.preferred_days.join(', ')}) · {s.time_window}
                  </p>
                  {s.adhd_support_notes && (
                    <p className="text-xs bg-[#E6F2DD] border border-[#B1D3B9] rounded-xl p-3 text-[#27403A]">
                      <strong>Specialised Note:</strong> {s.adhd_support_notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Attendance Tracker */}
        {activeTab === 'attendance' && (
          <section className="bg-white border border-[#B1D3B9] rounded-3xl p-6 space-y-5">
            <div>
              <h2 className="font-serif text-3xl font-semibold">Attendance Tracker</h2>
              <p className="text-sm text-[#4B7268] mt-1">
                Marking a student <strong>Absent</strong> triggers an automated EmailJS alert.
              </p>
            </div>
            <div className="space-y-4">
              {students.map((s) => (
                <div
                  key={s.id}
                  className="border border-[#B1D3B9] rounded-2xl p-5 bg-[#FAFDF8] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="font-serif text-2xl font-semibold">{s.full_name}</h3>
                    <p className="text-xs text-[#4B7268] mt-0.5">
                      {s.program_title} · Current status:{' '}
                      <strong className="capitalize text-[#27403A]">
                        {s.attendance_status || 'unmarked'}
                      </strong>
                      {s.parent_notified && (
                        <span className="ml-2 text-[#4B7268] font-semibold">
                          (Alert Sent)
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(['present', 'absent', 'late', 'excused'] as AttendanceStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => markAttendance(s, st)}
                        className={`px-4 py-2 rounded-full text-xs font-semibold capitalize border cursor-pointer transition-colors ${
                          s.attendance_status === st
                            ? st === 'absent'
                              ? 'bg-red-700 text-white border-red-700'
                              : 'bg-[#4B7268] text-white border-[#4B7268]'
                            : 'bg-white text-[#27403A] border-[#B1D3B9] hover:bg-[#E6F2DD]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Progress Reports Manager */}
        {activeTab === 'reports' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={publishReport}
              className="lg:col-span-5 bg-white border border-[#B1D3B9] rounded-3xl p-6 space-y-4"
            >
              <h2 className="font-serif text-3xl font-semibold">Publish Weekly Report</h2>
              <div>
                <label className="block text-xs font-semibold text-[#4B7268] mb-1">Student</label>
                <select
                  value={reportStudentId}
                  onChange={(e) => setReportStudentId(e.target.value)}
                  className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-2.5 text-sm"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B7268] mb-1">
                  Current Focus
                </label>
                <input
                  value={reportFocus}
                  onChange={(e) => setReportFocus(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B7268] mb-1">
                  Classes Completed This Week
                </label>
                <input
                  type="number"
                  min={0}
                  max={7}
                  value={reportCompleted}
                  onChange={(e) => setReportCompleted(e.target.value)}
                  className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B7268] mb-1">
                  Teacher Note
                </label>
                <textarea
                  rows={3}
                  value={reportNote}
                  onChange={(e) => setReportNote(e.target.value)}
                  className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#4B7268] hover:bg-[#27403A] text-white text-sm font-medium py-3 rounded-full cursor-pointer"
              >
                Publish to Parent Portal
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-[#B1D3B9] rounded-3xl p-6 space-y-4">
              <h2 className="font-serif text-3xl font-semibold">Recent Reports</h2>
              <div className="space-y-3">
                {publishedReports.map((r) => (
                  <div key={r.id} className="border border-[#B1D3B9] rounded-2xl p-4 bg-[#FAFDF8]">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-serif text-xl font-semibold">{r.student}</p>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#E6F2DD] text-[#4B7268]">
                        {r.completed} classes completed
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#4B7268] mt-1">{r.focus}</p>
                    <p className="text-sm text-[#27403A]/80 mt-2">{r.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Programs & Testimonials */}
        {activeTab === 'programs' && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#B1D3B9] rounded-3xl p-6 space-y-4">
              <h2 className="font-serif text-3xl font-semibold">
                Active Programs ({FALLBACK_PROGRAMS.length})
              </h2>
              <div className="space-y-2.5">
                {FALLBACK_PROGRAMS.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between border border-[#B1D3B9]/70 rounded-xl px-4 py-3 bg-[#FAFDF8]"
                  >
                    <div>
                      <p className="font-medium text-sm text-[#27403A]">{p.title}</p>
                      <p className="text-xs text-[#4B7268]">{p.category}</p>
                    </div>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#E6F2DD] text-[#4B7268]">
                      Active
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white border border-[#B1D3B9] rounded-3xl p-6 space-y-4">
              <h2 className="font-serif text-3xl font-semibold">Published Reviews</h2>
              <div className="space-y-3">
                {FALLBACK_TESTIMONIALS.map((t) => (
                  <div key={t.id} className="border border-[#B1D3B9]/70 rounded-xl p-4 bg-[#FAFDF8]">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-[#27403A]">{t.parent_name}</span>
                      <span className="text-[#4B7268]">
                        {t.country} · {t.rating}/5
                      </span>
                    </div>
                    <p className="text-sm text-[#27403A]/80">“{t.comment}”</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
