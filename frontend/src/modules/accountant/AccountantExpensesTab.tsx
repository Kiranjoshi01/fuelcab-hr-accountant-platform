import React, { useState } from 'react';
import { CheckCircle2, Plus, X, XCircle } from 'lucide-react';
import { apiFetch, formatINR } from '../../shared/api';
import { Employee, ExpenseClaim } from '../../shared/types';

export function AccountantExpensesTab({
  claims,
  employees,
  onReload,
}: {
  claims: ExpenseClaim[];
  employees: Employee[];
  onReload: () => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    employeeId: employees[0]?.id || 0,
    title: '',
    category: 'FUEL' as 'TRAVEL' | 'FUEL' | 'MEAL' | 'EQUIPMENT' | 'OTHER',
    amount: 1500,
    claimDate: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/accountant/expenses', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          employeeId: Number(form.employeeId),
          amount: Number(form.amount),
        }),
      });
      setModalOpen(false);
      setForm({ ...form, title: '', notes: '' });
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create expense claim');
    }
  };

  const handleStatus = async (id: number, status: 'APPROVED' | 'PAID' | 'REJECTED') => {
    setError(null);
    try {
      await apiFetch(`/accountant/expenses/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update claim status');
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white">
            Expense &amp; Reimbursement Claims
          </h3>
          <p className="text-xs text-gray-500 dark:text-emerald-200/70">
            Approved reimbursements for a pay month are automatically included when generating
            payroll.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({ ...form, employeeId: employees[0]?.id || 0 });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1D523B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#153f2d]"
        >
          <Plus className="h-4 w-4" /> Add Expense Claim
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-[#1f3d30] dark:bg-[#0c1d16]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-[#1f3d30] dark:bg-[#091610] dark:text-emerald-200/70">
              <tr>
                <th className="px-4 py-3.5">Employee</th>
                <th className="px-4 py-3.5">Claim Title</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Amount</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#193328]">
              {claims.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold">{c.employee.fullName}</div>
                    <div className="text-xs text-gray-500">{c.employee.empCode}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium">{c.title}</div>
                    {c.notes && <div className="text-xs text-gray-500">{c.notes}</div>}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-semibold">{c.category}</td>
                  <td className="px-4 py-3.5 text-xs">{c.claimDate.slice(0, 10)}</td>
                  <td className="px-4 py-3.5 font-bold">{formatINR(c.amount)}</td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        c.status === 'APPROVED' || c.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : c.status === 'PENDING'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {c.status === 'PENDING' && (
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStatus(c.id, 'APPROVED')}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1D523B] px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatus(c.id, 'REJECTED')}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    )}
                    {c.status === 'APPROVED' && (
                      <button
                        type="button"
                        onClick={() => handleStatus(c.id, 'PAID')}
                        className="rounded-lg border border-[#1D523B] px-2.5 py-1 text-xs font-semibold text-[#1D523B] dark:border-[#7AC93B] dark:text-[#7AC93B]"
                      >
                        Mark Paid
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
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-[#1f3d30] dark:bg-[#0c1d16]">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">New Expense Claim</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">Employee</label>
                <select
                  value={form.employeeId}
                  onChange={(e) => setForm({ ...form, employeeId: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                >
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.empCode} — {e.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Claim Title</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as any })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                  >
                    <option value="FUEL">FUEL</option>
                    <option value="TRAVEL">TRAVEL</option>
                    <option value="MEAL">MEAL</option>
                    <option value="EQUIPMENT">EQUIPMENT</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Amount (₹)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Claim Date</label>
                <input
                  type="date"
                  required
                  value={form.claimDate}
                  onChange={(e) => setForm({ ...form, claimDate: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1D523B] px-5 py-2 text-sm font-semibold text-white"
                >
                  Submit Claim
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
