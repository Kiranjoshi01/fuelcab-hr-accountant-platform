import React, { useState } from 'react';
import { Pencil, X } from 'lucide-react';
import { apiFetch, formatINR } from '../../shared/api';
import { Employee } from '../../shared/types';

export function AccountantSalariesTab({
  employees,
  onReload,
}: {
  employees: Employee[];
  onReload: () => void;
}) {
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    ctcAnnual: 600000,
    basicMonthly: 25000,
    hraMonthly: 12500,
    conveyanceMonthly: 2000,
    specialAllowanceMonthly: 9500,
    otherAllowanceMonthly: 1000,
    pfEnabled: true,
    pfEmployeeMonthly: 1800,
    esiEnabled: false,
    esiMonthly: 0,
    professionalTaxMonthly: 200,
    tdsMonthly: 1000,
    otherDeductionsMonthly: 0,
    paymentMode: 'BANK_TRANSFER' as 'BANK_TRANSFER' | 'CHEQUE' | 'UPI',
  });

  const openEditor = (emp: Employee) => {
    const s = emp.salaryStructure;
    setEditingEmp(emp);
    setForm({
      ctcAnnual: s?.ctcAnnual ?? 600000,
      basicMonthly: s?.basicMonthly ?? 25000,
      hraMonthly: s?.hraMonthly ?? 12500,
      conveyanceMonthly: s?.conveyanceMonthly ?? 2000,
      specialAllowanceMonthly: s?.specialAllowanceMonthly ?? 9500,
      otherAllowanceMonthly: s?.otherAllowanceMonthly ?? 1000,
      pfEnabled: s?.pfEnabled ?? true,
      pfEmployeeMonthly: s?.pfEmployeeMonthly ?? 1800,
      esiEnabled: s?.esiEnabled ?? false,
      esiMonthly: s?.esiMonthly ?? 0,
      professionalTaxMonthly: s?.professionalTaxMonthly ?? 200,
      tdsMonthly: s?.tdsMonthly ?? 0,
      otherDeductionsMonthly: s?.otherDeductionsMonthly ?? 0,
      paymentMode: s?.paymentMode ?? 'BANK_TRANSFER',
    });
  };

  const liveMonthlyGross =
    Number(form.basicMonthly) +
    Number(form.hraMonthly) +
    Number(form.conveyanceMonthly) +
    Number(form.specialAllowanceMonthly) +
    Number(form.otherAllowanceMonthly);

  const liveDeductions =
    (form.pfEnabled ? Number(form.pfEmployeeMonthly) : 0) +
    (form.esiEnabled ? Number(form.esiMonthly) : 0) +
    Number(form.professionalTaxMonthly) +
    Number(form.tdsMonthly) +
    Number(form.otherDeductionsMonthly);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmp) return;
    setSaving(true);
    setError(null);
    try {
      await apiFetch(`/accountant/salaries/${editingEmp.id}`, {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setEditingEmp(null);
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save salary structure');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold text-gray-900 dark:text-white">
          Employee Salary Structures
        </h3>
        <p className="text-xs text-gray-500 dark:text-emerald-200/70">
          Configure monthly earnings (Basic, HRA, Conveyance, Allowances) and statutory deductions
          (PF, ESI, PT, TDS).
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-[#1f3d30] dark:bg-[#0c1d16]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-[#1f3d30] dark:bg-[#091610] dark:text-emerald-200/70">
              <tr>
                <th className="px-4 py-3.5">Employee</th>
                <th className="px-4 py-3.5">Annual CTC</th>
                <th className="px-4 py-3.5">Basic + HRA</th>
                <th className="px-4 py-3.5">Monthly Gross</th>
                <th className="px-4 py-3.5">Deductions</th>
                <th className="px-4 py-3.5">Est. Net Pay</th>
                <th className="px-4 py-3.5 text-right">Configure</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#193328]">
              {employees.map((emp) => {
                const s = emp.salaryStructure;
                const gross = s
                  ? s.basicMonthly +
                    s.hraMonthly +
                    s.conveyanceMonthly +
                    s.specialAllowanceMonthly +
                    s.otherAllowanceMonthly
                  : 0;
                const ded = s
                  ? (s.pfEnabled ? s.pfEmployeeMonthly : 0) +
                    (s.esiEnabled ? s.esiMonthly : 0) +
                    s.professionalTaxMonthly +
                    s.tdsMonthly +
                    s.otherDeductionsMonthly
                  : 0;
                const net = Math.max(0, gross - ded);

                return (
                  <tr key={emp.id} className="hover:bg-gray-50/60 dark:hover:bg-[#10261d]">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-gray-900 dark:text-white">
                        {emp.fullName}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-emerald-200/60">
                        {emp.empCode} &bull; {emp.department}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold">
                      {s ? formatINR(s.ctcAnnual) : 'Not Set'}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-emerald-200/80">
                      {s ? `${formatINR(s.basicMonthly)} + ${formatINR(s.hraMonthly)}` : '—'}
                    </td>
                    <td className="px-4 py-3.5 font-medium">{s ? formatINR(gross) : '—'}</td>
                    <td className="px-4 py-3.5 text-red-600 dark:text-red-400">
                      {s ? formatINR(ded) : '—'}
                    </td>
                    <td className="px-4 py-3.5 font-extrabold text-[#1D523B] dark:text-[#7AC93B]">
                      {s ? formatINR(net) : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditor(emp)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100 dark:border-[#244838] dark:text-emerald-100 dark:hover:bg-[#163427]"
                      >
                        <Pencil className="h-3.5 w-3.5" /> {s ? 'Edit' : 'Setup'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editingEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-[#1f3d30] dark:bg-[#0c1d16]">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Salary Structure — {editingEmp.fullName}
                </h3>
                <p className="text-xs text-gray-500">
                  {editingEmp.empCode} &bull; {editingEmp.designation}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingEmp(null)}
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
                  Annual CTC (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.ctcAnnual}
                  onChange={(e) => setForm({ ...form, ctcAnnual: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Payment Mode
                </label>
                <select
                  value={form.paymentMode}
                  onChange={(e) => setForm({ ...form, paymentMode: e.target.value as any })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                >
                  <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                  <option value="UPI">UPI</option>
                  <option value="CHEQUE">CHEQUE</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Basic Monthly (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.basicMonthly}
                  onChange={(e) => setForm({ ...form, basicMonthly: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  HRA Monthly (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.hraMonthly}
                  onChange={(e) => setForm({ ...form, hraMonthly: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Conveyance Monthly (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.conveyanceMonthly}
                  onChange={(e) => setForm({ ...form, conveyanceMonthly: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Special Allowance (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.specialAllowanceMonthly}
                  onChange={(e) =>
                    setForm({ ...form, specialAllowanceMonthly: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Other Allowance (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.otherAllowanceMonthly}
                  onChange={(e) =>
                    setForm({ ...form, otherAllowanceMonthly: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  <input
                    type="checkbox"
                    checked={form.pfEnabled}
                    onChange={(e) => setForm({ ...form, pfEnabled: e.target.checked })}
                    className="accent-[#1D523B]"
                  />
                  Employee PF Monthly (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!form.pfEnabled}
                  value={form.pfEmployeeMonthly}
                  onChange={(e) =>
                    setForm({ ...form, pfEmployeeMonthly: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-50 dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  <input
                    type="checkbox"
                    checked={form.esiEnabled}
                    onChange={(e) => setForm({ ...form, esiEnabled: e.target.checked })}
                    className="accent-[#1D523B]"
                  />
                  ESI Monthly (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!form.esiEnabled}
                  value={form.esiMonthly}
                  onChange={(e) => setForm({ ...form, esiMonthly: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-50 dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Professional Tax (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.professionalTaxMonthly}
                  onChange={(e) =>
                    setForm({ ...form, professionalTaxMonthly: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Monthly TDS (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.tdsMonthly}
                  onChange={(e) => setForm({ ...form, tdsMonthly: Number(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Other Monthly Deductions (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.otherDeductionsMonthly}
                  onChange={(e) =>
                    setForm({ ...form, otherDeductionsMonthly: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 p-4 sm:col-span-2 dark:bg-[#10261d]">
                <div className="text-xs">
                  <span className="text-gray-500 dark:text-emerald-200/70">Monthly Gross: </span>
                  <strong className="text-gray-900 dark:text-white">
                    {formatINR(liveMonthlyGross)}
                  </strong>
                  <span className="mx-2 text-gray-400">&bull;</span>
                  <span className="text-gray-500 dark:text-emerald-200/70">Deductions: </span>
                  <strong className="text-red-600 dark:text-red-400">
                    {formatINR(liveDeductions)}
                  </strong>
                </div>
                <div className="text-sm font-extrabold text-[#1D523B] dark:text-[#7AC93B]">
                  Est. Net: {formatINR(Math.max(0, liveMonthlyGross - liveDeductions))}
                </div>
              </div>

              <div className="flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setEditingEmp(null)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 dark:border-[#244838] dark:text-emerald-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#1D523B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#153f2d]"
                >
                  {saving ? 'Saving...' : 'Save Salary Structure'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
