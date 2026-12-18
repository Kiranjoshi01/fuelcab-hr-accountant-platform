import React, { useState } from 'react';
import { CheckCircle2, Plus, X, XCircle } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { Employee, LeaveBalance, LeaveRequest, LeaveType } from '../../shared/types';

export function HrLeaveRequestsTab({
  requests,
  employees,
  leaveTypes,
  balances,
  onReload,
}: {
  requests: LeaveRequest[];
  employees: Employee[];
  leaveTypes: LeaveType[];
  balances: LeaveBalance[];
  onReload: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const enabledTypes = leaveTypes.filter((lt) => lt.enabled);
  const activeEmployees = employees.filter((e) => e.status !== 'INACTIVE');

  const [form, setForm] = useState({
    employeeId: activeEmployees[0]?.id || 0,
    leaveTypeId: enabledTypes[0]?.id || 0,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    days: 1,
    isHalfDay: false,
    reason: '',
  });

  const filtered = requests.filter(
    (r) => statusFilter === 'ALL' || r.status === statusFilter
  );

  const openModal = () => {
    setForm({
      employeeId: activeEmployees[0]?.id || 0,
      leaveTypeId: enabledTypes[0]?.id || 0,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date().toISOString().slice(0, 10),
      days: 1,
      isHalfDay: false,
      reason: '',
    });
    setError(null);
    setModalOpen(true);
  };

  const selectedBalance = balances.find(
    (b) => b.employeeId === Number(form.employeeId) && b.leaveTypeId === Number(form.leaveTypeId)
  );
  const remaining = selectedBalance
    ? Math.max(
        0,
        selectedBalance.allocated +
          selectedBalance.carriedForward -
          selectedBalance.used -
          selectedBalance.pending
      )
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch('/hr/leave-requests', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          employeeId: Number(form.employeeId),
          leaveTypeId: Number(form.leaveTypeId),
          days: form.isHalfDay ? 0.5 : Number(form.days),
        }),
      });
      setModalOpen(false);
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create leave request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (id: number, action: 'APPROVED' | 'REJECTED' | 'CANCELLED') => {
    const reviewNote = window.prompt(
      `Optional note for ${action.toLowerCase()} decision:`,
      action === 'APPROVED' ? 'Approved by HR' : ''
    );
    if (reviewNote === null) return;
    setError(null);
    try {
      await apiFetch(`/hr/leave-requests/${id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ action, reviewNote }),
      });
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to review request');
    }
  };

  return (
    <div className="space-y-4">
      {error && !modalOpen && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-[#1D523B] text-white'
                  : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 dark:border-[#1f3d30] dark:bg-[#0c1d16] dark:text-emerald-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1D523B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#153f2d]"
        >
          <Plus className="h-4 w-4" /> Submit Leave Request
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-[#1f3d30] dark:bg-[#0c1d16]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-[#1f3d30] dark:bg-[#091610] dark:text-emerald-200/70">
              <tr>
                <th className="px-4 py-3.5">Employee</th>
                <th className="px-4 py-3.5">Leave Type</th>
                <th className="px-4 py-3.5">Period</th>
                <th className="px-4 py-3.5">Days</th>
                <th className="px-4 py-3.5">Reason</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#193328]">
              {filtered.map((req) => (
                <tr key={req.id} className="hover:bg-gray-50/60 dark:hover:bg-[#10261d]">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {req.employee.fullName}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-emerald-200/60">
                      {req.employee.empCode} &bull; {req.employee.department}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-gray-800 dark:text-emerald-100">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: req.leaveType.color }}
                      />
                      {req.leaveType.name}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-emerald-200/80">
                    {req.startDate.slice(0, 10)} &rarr; {req.endDate.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3.5 font-bold">
                    {req.days} {req.isHalfDay ? '(Half)' : ''}
                  </td>
                  <td className="max-w-xs px-4 py-3.5 text-xs text-gray-600 dark:text-emerald-200/80">
                    {req.reason || '—'}
                    {req.reviewNote && (
                      <div className="mt-0.5 italic text-gray-400">Note: {req.reviewNote}</div>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        req.status === 'APPROVED'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : req.status === 'PENDING'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                      }`}
                    >
                      {req.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {req.status === 'PENDING' && (
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleReview(req.id, 'APPROVED')}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1D523B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#153f2d]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReview(req.id, 'REJECTED')}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    )}
                    {req.status === 'APPROVED' && (
                      <button
                        type="button"
                        onClick={() => handleReview(req.id, 'CANCELLED')}
                        className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-100 dark:border-[#244838] dark:text-emerald-200 dark:hover:bg-[#163427]"
                      >
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-[#1f3d30] dark:bg-[#0c1d16]">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Submit Leave Request
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-[#163427]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/60 dark:text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Employee *
                </label>
                <select
                  value={form.employeeId}
                  onChange={(e) => setForm({ ...form, employeeId: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                >
                  {activeEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.empCode} — {emp.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Leave Type (Enabled Only) *
                </label>
                <select
                  value={form.leaveTypeId}
                  onChange={(e) => setForm({ ...form, leaveTypeId: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                >
                  {enabledTypes.map((lt) => (
                    <option key={lt.id} value={lt.id}>
                      {lt.name} ({lt.code}) — {lt.paid ? 'Paid' : 'Unpaid'}
                    </option>
                  ))}
                </select>
                {remaining !== null && (
                  <p className="mt-1 text-xs font-medium text-[#1D523B] dark:text-[#7AC93B]">
                    Available balance: {remaining} days
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                    End Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex-1">
                  <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                    Total Leave Days *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0.5}
                    disabled={form.isHalfDay}
                    value={form.isHalfDay ? 0.5 : form.days}
                    onChange={(e) => setForm({ ...form, days: Number(e.target.value) })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-50 dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                  />
                </div>
                <label className="mt-5 flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.isHalfDay}
                    onChange={(e) => setForm({ ...form, isHalfDay: e.target.checked })}
                    className="accent-[#1D523B]"
                  />
                  Half-Day (0.5)
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Reason
                </label>
                <textarea
                  rows={2}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 dark:border-[#244838] dark:text-emerald-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#1D523B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#153f2d]"
                >
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
