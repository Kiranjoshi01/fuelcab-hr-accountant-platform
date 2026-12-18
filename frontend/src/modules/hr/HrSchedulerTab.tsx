import React, { useEffect, useState } from 'react';
import { CalendarDays, Eye, Mail, Plus, Send, Trash2 } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { EmailPreviewModal } from '../../shared/EmailPreviewModal';
import { EmailLog, Holiday, HrSettings } from '../../shared/types';

export function HrSchedulerTab({
  holidays,
  onReload,
}: {
  holidays: Holiday[];
  onReload: () => void;
}) {
  const [settings, setSettings] = useState<HrSettings | null>(null);
  const [saturdays, setSaturdays] = useState<Array<{ label: string; isoDate: string }>>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [previewEmail, setPreviewEmail] = useState<EmailLog | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sendingNow, setSendingNow] = useState(false);

  const [holidayForm, setHolidayForm] = useState({
    name: '',
    date: new Date().toISOString().slice(0, 10),
    type: 'PUBLIC' as 'PUBLIC' | 'COMPANY',
  });

  const loadData = async () => {
    const [sched, logs] = await Promise.all([
      apiFetch<{
        settings: HrSettings;
        upcomingLastSaturdays: Array<{ label: string; isoDate: string }>;
      }>('/hr/settings'),
      apiFetch<EmailLog[]>('/hr/email-logs'),
    ]);
    setSettings(sched.settings);
    setSaturdays(sched.upcomingLastSaturdays);
    setEmailLogs(logs);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await apiFetch('/hr/settings', {
      method: 'PUT',
      body: JSON.stringify({
        workingDaysPerWeek: Number(settings.workingDaysPerWeek),
        weekendDays: settings.weekendDays,
        monthlySummaryEnabled: settings.monthlySummaryEnabled,
        monthlySummaryTime: settings.monthlySummaryTime,
        monthlySummaryTimezone: settings.monthlySummaryTimezone,
        hrCopyEmail: settings.hrCopyEmail || '',
      }),
    });
    setNotice('HR working calendar & Last-Saturday email schedule saved.');
    loadData();
  };

  const handleSendNow = async () => {
    setSendingNow(true);
    setNotice(null);
    try {
      const res = await apiFetch<{ sentCount: number; monthLabel: string }>(
        '/hr/scheduler/send-now',
        { method: 'POST', body: JSON.stringify({}) }
      );
      setNotice(
        `Generated & dispatched ${res.sentCount} monthly leave summary email(s) for ${res.monthLabel}.`
      );
      loadData();
    } finally {
      setSendingNow(false);
    }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/hr/holidays', {
      method: 'POST',
      body: JSON.stringify({ ...holidayForm, optional: false }),
    });
    setHolidayForm({ ...holidayForm, name: '' });
    onReload();
  };

  const handleDeleteHoliday = async (id: number) => {
    await apiFetch(`/hr/holidays/${id}`, { method: 'DELETE' });
    onReload();
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Last-Saturday Monthly Email Scheduler */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16] lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                End-of-Month Leave Summary Scheduler (Last Saturday)
              </h3>
              <p className="text-xs text-gray-500 dark:text-emerald-200/70">
                Automatically emails every active employee their monthly leave breakdown &amp;
                balances on the last Saturday of each month.
              </p>
            </div>
            <button
              type="button"
              disabled={sendingNow}
              onClick={handleSendNow}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {sendingNow ? 'Sending...' : 'Run & Email Summaries Now'}
            </button>
          </div>

          {settings && (
            <form onSubmit={handleSaveSettings} className="grid gap-4 sm:grid-cols-2">
              <label className="flex items-center gap-2.5 rounded-lg border border-gray-200 p-3 text-sm font-semibold sm:col-span-2 dark:border-[#1f3d30]">
                <input
                  type="checkbox"
                  checked={settings.monthlySummaryEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, monthlySummaryEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#1D523B]"
                />
                Enable Automated Last-Saturday Leave Summary Emails
              </label>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Send Time (24h HH:MM)
                </label>
                <input
                  type="time"
                  value={settings.monthlySummaryTime}
                  onChange={(e) =>
                    setSettings({ ...settings, monthlySummaryTime: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Timezone
                </label>
                <select
                  value={settings.monthlySummaryTimezone}
                  onChange={(e) =>
                    setSettings({ ...settings, monthlySummaryTimezone: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                >
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Working Days / Week
                </label>
                <select
                  value={settings.workingDaysPerWeek}
                  onChange={(e) =>
                    setSettings({ ...settings, workingDaysPerWeek: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                >
                  <option value={5}>5 Days (Mon–Fri)</option>
                  <option value={6}>6 Days (Mon–Sat)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  HR Copy Email
                </label>
                <input
                  type="email"
                  value={settings.hrCopyEmail || ''}
                  onChange={(e) => setSettings({ ...settings, hrCopyEmail: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-emerald-200/60">
                  Upcoming Scheduled Last Saturdays
                </div>
                <div className="flex flex-wrap gap-2">
                  {saturdays.map((s) => (
                    <span
                      key={s.isoDate}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#1D523B]/20 bg-[#1D523B]/5 px-2.5 py-1 text-xs font-semibold text-[#1D523B] dark:border-[#7AC93B]/30 dark:bg-[#7AC93B]/10 dark:text-[#7AC93B]"
                    >
                      <CalendarDays className="h-3.5 w-3.5" />
                      {s.label}: {s.isoDate}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex justify-end sm:col-span-2">
                <button
                  type="submit"
                  className="rounded-xl bg-[#1D523B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#153f2d]"
                >
                  Save Schedule Settings
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Company Holiday Calendar */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16] lg:col-span-5">
          <h3 className="mb-3 text-base font-bold text-gray-900 dark:text-white">
            Holiday Calendar
          </h3>
          <form onSubmit={handleAddHoliday} className="mb-4 flex flex-wrap gap-2">
            <input
              required
              placeholder="Holiday name"
              value={holidayForm.name}
              onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })}
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-xs dark:border-[#244838] dark:bg-[#091610] dark:text-white"
            />
            <input
              type="date"
              required
              value={holidayForm.date}
              onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })}
              className="rounded-lg border border-gray-300 px-2.5 py-2 text-xs dark:border-[#244838] dark:bg-[#091610] dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-[#1D523B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#153f2d]"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {holidays.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2 text-xs dark:border-[#193328]"
              >
                <div>
                  <div className="font-semibold text-gray-900 dark:text-white">{h.name}</div>
                  <div className="text-gray-500 dark:text-emerald-200/60">
                    {h.date.slice(0, 10)} &bull; {h.type}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteHoliday(h.id)}
                  className="rounded p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* HR Email Outbox */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
        <div className="mb-3 flex items-center gap-2">
          <Mail className="h-4 w-4 text-[#1D523B] dark:text-[#7AC93B]" />
          <h3 className="text-base font-bold text-gray-900 dark:text-white">
            HR Monthly Leave Summary Email Outbox
          </h3>
        </div>
        {emailLogs.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-emerald-200/60">
            No leave summary emails dispatched yet. Click &ldquo;Run &amp; Email Summaries
            Now&rdquo; above to test.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-200 text-gray-500 dark:border-[#1f3d30] dark:text-emerald-200/60">
                <tr>
                  <th className="py-2.5 pr-3">Recipient</th>
                  <th className="py-2.5 pr-3">Subject</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 pr-3">Sent At</th>
                  <th className="py-2.5 text-right">Preview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#193328]">
                {emailLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-3 font-medium">
                      {log.recipientName} ({log.recipientEmail})
                    </td>
                    <td className="py-2.5 pr-3">{log.subject}</td>
                    <td className="py-2.5 pr-3">
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {log.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-gray-500">
                      {new Date(log.sentAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setPreviewEmail(log)}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 font-semibold hover:bg-gray-100 dark:border-[#244838] dark:hover:bg-[#163427]"
                      >
                        <Eye className="h-3.5 w-3.5" /> View Email
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <EmailPreviewModal email={previewEmail} onClose={() => setPreviewEmail(null)} />
    </div>
  );
}
