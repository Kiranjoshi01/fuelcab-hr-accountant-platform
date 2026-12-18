import React, { useState } from 'react';
import { Plus, SlidersHorizontal, X } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { LeaveType } from '../../shared/types';

const EMPTY_LEAVE_TYPE = {
  code: '',
  name: '',
  description: '',
  enabled: true,
  annualLimit: 12,
  accrualMode: 'UPFRONT' as 'UPFRONT' | 'MONTHLY',
  carryForward: false,
  maxCarryForward: 0,
  encashable: false,
  allowHalfDay: true,
  minNoticeDays: 0,
  maxConsecutiveDays: 10,
  requiresApproval: true,
  paid: true,
  applicableGender: 'ALL' as 'ALL' | 'MALE' | 'FEMALE',
  color: '#1D523B',
};

export function HrLeaveTypesTab({
  leaveTypes,
  onReload,
}: {
  leaveTypes: LeaveType[];
  onReload: () => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_LEAVE_TYPE);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckboxToggle = async (lt: LeaveType) => {
    setError(null);
    try {
      await apiFetch(`/hr/leave-types/${lt.id}/toggle`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: !lt.enabled }),
      });
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle leave type');
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_LEAVE_TYPE);
    setError(null);
    setModalOpen(true);
  };

  const openRulesEditor = (lt: LeaveType) => {
    setEditingId(lt.id);
    setForm({
      code: lt.code,
      name: lt.name,
      description: lt.description || '',
      enabled: lt.enabled,
      annualLimit: lt.annualLimit,
      accrualMode: lt.accrualMode,
      carryForward: lt.carryForward,
      maxCarryForward: lt.maxCarryForward,
      encashable: lt.encashable,
      allowHalfDay: lt.allowHalfDay,
      minNoticeDays: lt.minNoticeDays,
      maxConsecutiveDays: lt.maxConsecutiveDays,
      requiresApproval: lt.requiresApproval,
      paid: lt.paid,
      applicableGender: lt.applicableGender,
      color: lt.color,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...form,
        annualLimit: Number(form.annualLimit),
        maxCarryForward: Number(form.maxCarryForward),
        minNoticeDays: Number(form.minNoticeDays),
        maxConsecutiveDays: Number(form.maxConsecutiveDays),
      };
      if (editingId) {
        await apiFetch(`/hr/leave-types/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/hr/leave-types', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save leave type');
    } finally {
      setSaving(false);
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
        <div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white">
            Leave Types &amp; Company Policy Rules
          </h3>
          <p className="text-xs text-gray-500 dark:text-emerald-200/70">
            Use the checkboxes below to enable or disable leave types across FuelCab, and customize
            annual limits, accrual, carry-forward, and approval rules.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1D523B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#153f2d]"
        >
          <Plus className="h-4 w-4" /> Add Leave Type
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {leaveTypes.map((lt) => (
          <div
            key={lt.id}
            className={`rounded-xl border p-5 transition ${
              lt.enabled
                ? 'border-gray-200 bg-white dark:border-[#1f3d30] dark:bg-[#0c1d16]'
                : 'border-dashed border-gray-300 bg-gray-50/70 opacity-75 dark:border-[#1b352a] dark:bg-[#091510]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={lt.enabled}
                  onChange={() => handleCheckboxToggle(lt)}
                  className="mt-1 h-4 w-4 rounded border-gray-300 accent-[#1D523B]"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: lt.color }}
                    />
                    <span className="font-bold text-gray-900 dark:text-white">{lt.name}</span>
                    <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-bold text-gray-600 dark:bg-[#173327] dark:text-emerald-200">
                      {lt.code}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        lt.paid
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                      }`}
                    >
                      {lt.paid ? 'PAID' : 'UNPAID'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-emerald-200/70">
                    {lt.description || 'No description'}
                  </p>
                </div>
              </label>

              <button
                type="button"
                onClick={() => openRulesEditor(lt)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100 dark:border-[#244838] dark:text-emerald-100 dark:hover:bg-[#163427]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Rules
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-gray-100 pt-3 text-xs dark:border-[#193328]">
              <div>
                <span className="text-gray-400">Annual Limit</span>
                <div className="font-bold text-gray-800 dark:text-emerald-100">
                  {lt.annualLimit} days
                </div>
              </div>
              <div>
                <span className="text-gray-400">Accrual</span>
                <div className="font-bold text-gray-800 dark:text-emerald-100">{lt.accrualMode}</div>
              </div>
              <div>
                <span className="text-gray-400">Carry Forward</span>
                <div className="font-bold text-gray-800 dark:text-emerald-100">
                  {lt.carryForward ? `Up to ${lt.maxCarryForward}d` : 'No'}
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] text-gray-600 dark:text-emerald-200/70">
              <span className="rounded bg-gray-100 px-2 py-0.5 dark:bg-[#11261d]">
                Half-day: {lt.allowHalfDay ? 'Yes' : 'No'}
              </span>
              <span className="rounded bg-gray-100 px-2 py-0.5 dark:bg-[#11261d]">
                Min notice: {lt.minNoticeDays}d
              </span>
              <span className="rounded bg-gray-100 px-2 py-0.5 dark:bg-[#11261d]">
                Max streak: {lt.maxConsecutiveDays}d
              </span>
              <span className="rounded bg-gray-100 px-2 py-0.5 dark:bg-[#11261d]">
                Encashable: {lt.encashable ? 'Yes' : 'No'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-[#1f3d30] dark:bg-[#0c1d16]">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {editingId ? `Configure Rules — ${form.name}` : 'Create Leave Type'}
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

            <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Leave Code *
                </label>
                <input
                  required
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="e.g. CL"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Leave Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Casual Leave"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Policy Description
                </label>
                <input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Annual Limit (Days)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={form.annualLimit}
                  onChange={(e) => setForm({ ...form, annualLimit: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Accrual Mode
                </label>
                <select
                  value={form.accrualMode}
                  onChange={(e) => setForm({ ...form, accrualMode: e.target.value as any })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                >
                  <option value="UPFRONT">UPFRONT (Credited Jan 1)</option>
                  <option value="MONTHLY">MONTHLY (Pro-rata monthly)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Minimum Notice (Days)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.minNoticeDays}
                  onChange={(e) => setForm({ ...form, minNoticeDays: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Max Consecutive Days
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.maxConsecutiveDays}
                  onChange={(e) => setForm({ ...form, maxConsecutiveDays: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Max Carry Forward Days
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  disabled={!form.carryForward}
                  value={form.maxCarryForward}
                  onChange={(e) => setForm({ ...form, maxCarryForward: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-50 dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Applicable Gender &amp; Color
                </label>
                <div className="flex gap-2">
                  <select
                    value={form.applicableGender}
                    onChange={(e) => setForm({ ...form, applicableGender: e.target.value as any })}
                    className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                  >
                    <option value="ALL">ALL</option>
                    <option value="FEMALE">FEMALE</option>
                    <option value="MALE">MALE</option>
                  </select>
                  <input
                    type="color"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    className="h-9 w-12 cursor-pointer rounded-lg border border-gray-300 bg-transparent p-0.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-gray-200 p-3 sm:col-span-2 sm:grid-cols-3 dark:border-[#1f3d30]">
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.enabled}
                    onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                    className="accent-[#1D523B]"
                  />
                  Enabled
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.paid}
                    onChange={(e) => setForm({ ...form, paid: e.target.checked })}
                    className="accent-[#1D523B]"
                  />
                  Paid Leave
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.carryForward}
                    onChange={(e) => setForm({ ...form, carryForward: e.target.checked })}
                    className="accent-[#1D523B]"
                  />
                  Carry Forward
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.encashable}
                    onChange={(e) => setForm({ ...form, encashable: e.target.checked })}
                    className="accent-[#1D523B]"
                  />
                  Encashable
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.allowHalfDay}
                    onChange={(e) => setForm({ ...form, allowHalfDay: e.target.checked })}
                    className="accent-[#1D523B]"
                  />
                  Allow Half-Day
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.requiresApproval}
                    onChange={(e) => setForm({ ...form, requiresApproval: e.target.checked })}
                    className="accent-[#1D523B]"
                  />
                  Requires Approval
                </label>
              </div>

              <div className="flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 dark:border-[#244838] dark:text-emerald-100 dark:hover:bg-[#163427]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#1D523B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#153f2d]"
                >
                  {saving ? 'Saving...' : 'Save Leave Rules'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
