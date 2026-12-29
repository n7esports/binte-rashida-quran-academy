'use client';

import React, { useEffect, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  KeyRound,
  LogOut,
  Plus,
  Shield,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  Calendar,
  BookOpen,
  FileText,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  createParentAccount,
  deleteUserAccount,
  resetParentPassword,
  toggleUserStatus,
} from '@/app/actions/admin-users';
import {
  archiveRecord,
  createRecord,
  permanentDeleteRecord,
} from '@/app/actions/academy-crud';

type AdminTab = 'users' | 'students' | 'schedules' | 'invoices' | 'audit';

interface ProfileRow {
  id: string;
  user_id: string;
  role: 'admin' | 'teacher' | 'parent';
  full_name: string;
  phone_whatsapp: string | null;
  timezone: string;
  status: 'active' | 'suspended' | 'archived';
  is_archived: boolean;
}

interface StudentRow {
  id: string;
  parent_profile_id: string;
  full_name: string;
  course_level: string;
  timezone: string;
  monthly_fee: number;
  is_archived: boolean;
}

interface ScheduleRow {
  id: string;
  student_id: string;
  teacher_id: string;
  day_of_week: number;
  start_time_utc: string;
  duration_minutes: number;
  meeting_link: string | null;
  is_archived: boolean;
}

interface InvoiceRow {
  id: string;
  parent_profile_id: string;
  invoice_number: string;
  billing_month: string;
  total_amount: number;
  paid_amount: number;
  currency: string;
  status: string;
  receipt_status: string;
  is_archived: boolean;
}

interface AuditRow {
  id: string;
  actor_user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  created_at: string;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AdminPortalClient() {
  const [tab, setTab] = useState<AdminTab>('users');
  const [showArchived, setShowArchived] = useState(false);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [schedules, setSchedules] = useState<ScheduleRow[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [audits, setAudits] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Create account modal
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserId, setNewUserId] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState<'parent' | 'teacher'>('parent');

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<ProfileRow | null>(null);
  const [resetPwdValue, setResetPwdValue] = useState('');

  // Confirm delete modal
  const [confirmDelete, setConfirmDelete] = useState<{
    label: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  function flash(type: 'ok' | 'err', text: string) {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  }

  async function loadAll() {
    setLoading(true);
    const supabase = createClient();
    const [p, s, sc, inv, au] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('students').select('*').order('created_at', { ascending: false }),
      supabase.from('schedules').select('*').order('day_of_week', { ascending: true }),
      supabase.from('invoices').select('*').order('created_at', { ascending: false }),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(50),
    ]);
    if (p.data) setProfiles(p.data as ProfileRow[]);
    if (s.data) setStudents(s.data as StudentRow[]);
    if (sc.data) setSchedules(sc.data as ScheduleRow[]);
    if (inv.data) setInvoices(inv.data as InvoiceRow[]);
    if (au.data) setAudits(au.data as AuditRow[]);
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function copyCredentials(userId: string, password: string) {
    const portalUrl = `${window.location.origin}/login`;
    const text = [
      'Binte Rashida Quran Academy — Portal Access',
      `Portal: ${portalUrl}`,
      `User ID: ${userId}`,
      `Password: ${password}`,
    ].join('\n');
    await navigator.clipboard.writeText(text);
    flash('ok', 'Credentials copied for WhatsApp.');
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    const res = await createParentAccount({
      user_id: newUserId,
      password: newPassword,
      full_name: newFullName,
      phone_whatsapp: newPhone,
      role: newRole,
    });
    if (res.error) {
      flash('err', res.error);
      return;
    }
    await copyCredentials(res.user_id || newUserId, newPassword);
    setShowAddUser(false);
    setNewUserId('');
    setNewPassword('');
    setNewFullName('');
    setNewPhone('');
    await loadAll();
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    const res = await resetParentPassword({
      profile_id: resetTarget.id,
      new_password: resetPwdValue,
    });
    if (res.error) {
      flash('err', res.error);
      return;
    }
    await copyCredentials(resetTarget.user_id, resetPwdValue);
    setResetTarget(null);
    setResetPwdValue('');
    await loadAll();
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = '/login';
  }

  const visibleProfiles = profiles.filter((p) =>
    showArchived ? p.is_archived : !p.is_archived
  );
  const visibleStudents = students.filter((s) =>
    showArchived ? s.is_archived : !s.is_archived
  );
  const visibleInvoices = invoices.filter((i) =>
    showArchived ? i.is_archived : !i.is_archived
  );

  return (
    <div className="min-h-screen bg-[#080C14] text-slate-100">
      <header className="border-b border-slate-800 bg-[#0A0D14] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-[#10B981]" />
            <span className="font-semibold text-white tracking-tight">Admin Portal</span>
            <span className="text-[11px] uppercase tracking-wider px-2 py-0.5 rounded bg-[#0F766E]/25 text-[#10B981] border border-[#10B981]/30">
              Full Authority
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-800 hover:border-[#10B981]/50 text-slate-300 cursor-pointer"
            >
              {showArchived ? 'Showing Archived' : 'Showing Active'}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-800 hover:border-slate-600 text-slate-300 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {message && (
          <div
            className={`px-4 py-3 rounded-lg text-sm border flex items-center justify-between ${
              message.type === 'ok'
                ? 'bg-[#0F766E]/20 border-[#10B981]/40 text-[#10B981]'
                : 'bg-red-950/60 border-red-900/70 text-red-300'
            }`}
          >
            <span>{message.text}</span>
            <button type="button" onClick={() => setMessage(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4">
          {[
            { id: 'users' as AdminTab, label: 'Users & Credentials', icon: Users },
            { id: 'students' as AdminTab, label: 'Families & Students', icon: BookOpen },
            { id: 'schedules' as AdminTab, label: 'Schedules (UTC)', icon: Calendar },
            { id: 'invoices' as AdminTab, label: 'Billing & Invoices', icon: Wallet },
            { id: 'audit' as AdminTab, label: 'Audit Logs', icon: FileText },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#10B981] text-[#080C14] border-[#10B981]'
                    : 'bg-[#0A0D14] text-slate-300 border-slate-800 hover:border-slate-600'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="text-sm text-slate-400 py-12 text-center">Loading live data from Supabase...</div>
        ) : (
          <>
            {/* USERS TAB */}
            {tab === 'users' && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white">Parent &amp; Teacher Accounts</h2>
                  <button
                    type="button"
                    onClick={() => setShowAddUser(true)}
                    className="inline-flex items-center gap-1.5 bg-[#10B981] hover:bg-[#0F766E] text-[#080C14] font-semibold text-xs px-4 py-2 rounded-lg cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    Add Parent / Teacher
                  </button>
                </div>

                {visibleProfiles.length === 0 ? (
                  <div className="bg-[#0A0D14] border border-slate-800 rounded-xl p-10 text-center space-y-3">
                    <p className="text-sm text-slate-400">
                      No {showArchived ? 'archived' : 'active'} accounts yet. Click + Add Parent / Teacher to create the first account.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto bg-[#0A0D14] border border-slate-800 rounded-xl">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-4 py-3">User ID</th>
                          <th className="px-4 py-3">Full Name</th>
                          <th className="px-4 py-3">Role</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {visibleProfiles.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-900/40">
                            <td className="px-4 py-3 font-mono text-xs text-[#10B981]">{p.user_id}</td>
                            <td className="px-4 py-3 text-white">{p.full_name}</td>
                            <td className="px-4 py-3 capitalize text-slate-300">{p.role}</td>
                            <td className="px-4 py-3">
                              <span
                                className={`text-xs px-2 py-0.5 rounded border ${
                                  p.status === 'active'
                                    ? 'border-[#10B981]/40 text-[#10B981] bg-[#0F766E]/20'
                                    : 'border-amber-800 text-amber-300 bg-amber-950/40'
                                }`}
                              >
                                {p.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setResetTarget(p)}
                                className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded border border-slate-700 hover:border-[#10B981] text-slate-200 cursor-pointer"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                Reset Password
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const next = p.status === 'active' ? 'suspended' : 'active';
                                  const r = await toggleUserStatus({ profile_id: p.id, status: next });
                                  if (r.error) flash('err', r.error);
                                  else {
                                    flash('ok', `Account ${next}.`);
                                    await loadAll();
                                  }
                                }}
                                className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded border border-slate-700 hover:border-amber-500 text-slate-200 cursor-pointer"
                              >
                                <Archive className="w-3.5 h-3.5" />
                                {p.status === 'active' ? 'Suspend' : 'Activate'}
                              </button>
                              {p.role !== 'admin' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDelete({
                                      label: `permanently delete account "${p.user_id}"`,
                                      onConfirm: async () => {
                                        const r = await deleteUserAccount({ profile_id: p.id });
                                        if (r.error) flash('err', r.error);
                                        else {
                                          flash('ok', 'Account deleted.');
                                          await loadAll();
                                        }
                                      },
                                    })
                                  }
                                  className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded border border-red-900 text-red-400 hover:bg-red-950/60 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* STUDENTS TAB */}
            {tab === 'students' && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white">Students ({visibleStudents.length})</h2>
                  <button
                    type="button"
                    onClick={async () => {
                      const parent = profiles.find((p) => p.role === 'parent');
                      if (!parent) {
                        flash('err', 'Create a Parent account first before adding a student.');
                        return;
                      }
                      const name = window.prompt('Student Full Name:');
                      if (!name) return;
                      const res = await createRecord('students', {
                        parent_profile_id: parent.id,
                        full_name: name,
                        course_level: 'Noorani Qaida',
                        monthly_fee: 0,
                      });
                      if (res.error) flash('err', res.error);
                      else {
                        flash('ok', `Student "${name}" added.`);
                        await loadAll();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 bg-[#10B981] hover:bg-[#0F766E] text-[#080C14] font-semibold text-xs px-4 py-2 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Add Student
                  </button>
                </div>

                {visibleStudents.length === 0 ? (
                  <div className="bg-[#0A0D14] border border-slate-800 rounded-xl p-10 text-center text-sm text-slate-400">
                    No students added yet. Click + Add Student to enroll the first student.
                  </div>
                ) : (
                  <div className="overflow-x-auto bg-[#0A0D14] border border-slate-800 rounded-xl">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-4 py-3">Student</th>
                          <th className="px-4 py-3">Course Level</th>
                          <th className="px-4 py-3">Timezone</th>
                          <th className="px-4 py-3">Monthly Fee</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {visibleStudents.map((s) => (
                          <tr key={s.id}>
                            <td className="px-4 py-3 text-white">{s.full_name}</td>
                            <td className="px-4 py-3 text-slate-300">{s.course_level}</td>
                            <td className="px-4 py-3 font-mono text-xs text-slate-400">{s.timezone}</td>
                            <td className="px-4 py-3 text-slate-300">{s.monthly_fee}</td>
                            <td className="px-4 py-3 text-right space-x-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  await archiveRecord('students', s.id, !s.is_archived);
                                  await loadAll();
                                }}
                                className="text-xs px-2.5 py-1 rounded border border-slate-700 text-slate-300 cursor-pointer"
                              >
                                {s.is_archived ? 'Restore' : 'Archive'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({
                                    label: `permanently delete student "${s.full_name}"`,
                                    onConfirm: async () => {
                                      await permanentDeleteRecord('students', s.id);
                                      await loadAll();
                                    },
                                  })
                                }
                                className="text-xs px-2.5 py-1 rounded border border-red-900 text-red-400 cursor-pointer"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* SCHEDULES TAB */}
            {tab === 'schedules' && (
              <section className="bg-[#0A0D14] border border-slate-800 rounded-xl p-6">
                {schedules.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-6">
                    No schedules configured yet. All class times are stored in UTC and converted automatically for parents.
                  </p>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                      <tr>
                        <th className="py-2">Day (UTC)</th>
                        <th className="py-2">Start Time (UTC)</th>
                        <th className="py-2">Duration</th>
                        <th className="py-2">Link</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {schedules.map((sc) => (
                        <tr key={sc.id}>
                          <td className="py-2.5">{DAYS[sc.day_of_week] ?? sc.day_of_week}</td>
                          <td className="py-2.5 font-mono text-[#10B981]">{sc.start_time_utc}</td>
                          <td className="py-2.5">{sc.duration_minutes} min</td>
                          <td className="py-2.5 text-slate-400 truncate max-w-[200px]">
                            {sc.meeting_link || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
            )}

            {/* INVOICES TAB */}
            {tab === 'invoices' && (
              <section className="bg-[#0A0D14] border border-slate-800 rounded-xl p-6">
                {visibleInvoices.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-6">
                    No invoices generated yet.
                  </p>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                      <tr>
                        <th className="py-2">Invoice #</th>
                        <th className="py-2">Month</th>
                        <th className="py-2">Total</th>
                        <th className="py-2">Status</th>
                        <th className="py-2">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {visibleInvoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="py-2.5 font-mono text-xs text-[#10B981]">{inv.invoice_number}</td>
                          <td className="py-2.5">{inv.billing_month}</td>
                          <td className="py-2.5">
                            {inv.currency} {inv.total_amount}
                          </td>
                          <td className="py-2.5">{inv.status}</td>
                          <td className="py-2.5">{inv.receipt_status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
            )}

            {/* AUDIT LOGS TAB */}
            {tab === 'audit' && (
              <section className="bg-[#0A0D14] border border-slate-800 rounded-xl p-6">
                {audits.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-6">No audit entries yet.</p>
                ) : (
                  <div className="divide-y divide-slate-800">
                    {audits.map((a) => (
                      <div key={a.id} className="py-3 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-mono text-[#10B981]">{a.action}</span>
                          <span className="text-slate-400 ml-2">on {a.entity_type}</span>
                          <span className="text-slate-500 ml-2">by {a.actor_user_id || 'system'}</span>
                        </div>
                        <span className="text-slate-500">
                          {new Date(a.created_at).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>

      {/* ADD USER MODAL */}
      {showAddUser && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateUser}
            className="w-full max-w-md bg-[#0A0D14] border border-slate-800 rounded-xl p-6 space-y-4"
          >
            <h3 className="text-lg font-semibold text-white">Add Parent / Teacher Account</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setNewRole('parent')}
                className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  newRole === 'parent'
                    ? 'bg-[#10B981] text-[#080C14] border-[#10B981]'
                    : 'border-slate-800 text-slate-300'
                }`}
              >
                Parent
              </button>
              <button
                type="button"
                onClick={() => setNewRole('teacher')}
                className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  newRole === 'teacher'
                    ? 'bg-[#10B981] text-[#080C14] border-[#10B981]'
                    : 'border-slate-800 text-slate-300'
                }`}
              >
                Teacher
              </button>
            </div>
            <input
              required
              placeholder="User ID (e.g. parent_0104)"
              value={newUserId}
              onChange={(e) => setNewUserId(e.target.value)}
              className="w-full rounded-lg bg-[#080C14] border border-slate-800 px-3 py-2.5 text-sm text-white"
            />
            <input
              required
              placeholder="Full Name"
              value={newFullName}
              onChange={(e) => setNewFullName(e.target.value)}
              className="w-full rounded-lg bg-[#080C14] border border-slate-800 px-3 py-2.5 text-sm text-white"
            />
            <input
              required
              type="text"
              minLength={6}
              placeholder="Initial Password (min 6 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg bg-[#080C14] border border-slate-800 px-3 py-2.5 text-sm text-white"
            />
            <input
              placeholder="WhatsApp Number (optional)"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className="w-full rounded-lg bg-[#080C14] border border-slate-800 px-3 py-2.5 text-sm text-white"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddUser(false)}
                className="px-4 py-2 rounded-lg text-xs border border-slate-700 text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#10B981] text-[#080C14] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Create &amp; Copy for WhatsApp
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleResetPassword}
            className="w-full max-w-sm bg-[#0A0D14] border border-slate-800 rounded-xl p-6 space-y-4"
          >
            <h3 className="text-lg font-semibold text-white">
              Reset Password — <span className="font-mono text-[#10B981]">{resetTarget.user_id}</span>
            </h3>
            <input
              required
              minLength={6}
              type="text"
              placeholder="Enter new password"
              value={resetPwdValue}
              onChange={(e) => setResetPwdValue(e.target.value)}
              className="w-full rounded-lg bg-[#080C14] border border-slate-800 px-3 py-2.5 text-sm text-white"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-lg text-xs border border-slate-700 text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#10B981] text-[#080C14] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Save &amp; Copy
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0A0D14] border border-red-900/70 rounded-xl p-6 space-y-4">
            <h3 className="text-lg font-semibold text-white">Confirm Permanent Delete</h3>
            <p className="text-sm text-slate-400">
              Are you sure you want to {confirmDelete.label}? This action cannot be undone and will be logged in audit logs.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-lg text-xs border border-slate-700 text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await confirmDelete.onConfirm();
                  setConfirmDelete(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-500 text-white cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
