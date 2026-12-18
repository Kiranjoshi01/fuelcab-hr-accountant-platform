import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  Lock,
  Mail,
  Play,
  Save,
  Send,
} from 'lucide-react';
import { apiDownloadBlob, apiFetch, formatINR, MONTH_NAMES } from '../../shared/api';
import { PayrollRun, Payslip } from '../../shared/types';

export function AccountantPayrollTab({
  runs,
  onReload,
  onOpenPayslipStudio,
}: {
  runs: PayrollRun[];
  onReload: () => void;
  onOpenPayslipStudio: (payslipId: number) => void;
}) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [workingDays, setWorkingDays] = useState(26);
  const [selectedRunId, setSelectedRunId] = useState<number | null>(runs[0]?.id || null);
  const [edits, setEdits] = useState<
    Record<number, { lopDays: number; bonus: number; reimbursement: number; overtimePay: number; tds: number }>
  >({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeRun =
    runs.find((r) => r.id === selectedRunId) ??
    runs.find((r) => r.month === month && r.year === year) ??
    runs[0] ??
    null;

  const handleGenerate = async () => {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const created = await apiFetch<PayrollRun>('/accountant/payroll/generate', {
        method: 'POST',
        body: JSON.stringify({ month, year, workingDays }),
      });
      setSelectedRunId(created.id);
      setNotice(
        `Payroll generated for ${MONTH_NAMES[month - 1]} ${year} (${created.employeeCount} employees).`
      );
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate payroll');
    } finally {
      setBusy(false);
    }
  };

  const getRowEdit = (p: Payslip) =>
    edits[p.id] ?? {
      lopDays: p.lopDays,
      bonus: p.bonus,
      reimbursement: p.reimbursement,
      overtimePay: p.overtimePay,
      tds: p.tds,
    };

  const handleSavePayslipRow = async (p: Payslip) => {
    setError(null);
    try {
      await apiFetch(`/accountant/payroll/payslips/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify(getRowEdit(p)),
      });
      setEdits((prev) => {
        const next = { ...prev };
        delete next[p.id];
        return next;
      });
      setNotice(`Updated payslip calculations for ${p.employee.fullName}.`);
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update payslip');
    }
  };

  const handleFinalize = async () => {
    if (!activeRun) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/accountant/payroll/${activeRun.id}/finalize`, { method: 'POST' });
      setNotice(`Payroll for ${MONTH_NAMES[activeRun.month - 1]} ${activeRun.year} is FINALIZED.`);
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to finalize payroll');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSingle = async (p: Payslip) => {
    setNotice(null);
    setError(null);
    try {
      const res = await apiFetch<{ status: string; employee: string; email: string }>(
        `/accountant/payslips/${p.id}/email`,
        { method: 'POST' }
      );
      setNotice(`Payslip emailed to ${res.employee} (${res.email}) — Status: ${res.status}`);
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to email payslip');
    }
  };

  const handleEmailAll = async () => {
    if (!activeRun) return;
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await apiFetch<{ count: number }>(
        `/accountant/payroll/${activeRun.id}/email-all`,
        { method: 'POST' }
      );
      setNotice(`Emailed ${res.count} payslip(s) with PDF attachments.`);
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to email payslips');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Generate Controls */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                Month
              </label>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
              >
                {MONTH_NAMES.map((m, idx) => (
                  <option key={m} value={idx + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                Year
              </label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-24 rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                Working Days
              </label>
              <input
                type="number"
                min={1}
                max={31}
                value={workingDays}
                onChange={(e) => setWorkingDays(Number(e.target.value))}
                className="w-24 rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
              />
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleGenerate}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1D523B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#153f2d] disabled:opacity-60"
            >
              <Play className="h-4 w-4" />
              Generate / Refresh Payroll
            </button>
          </div>

          {runs.length > 0 && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                Inspect Payroll Run
              </label>
              <select
                value={activeRun?.id || ''}
                onChange={(e) => setSelectedRunId(Number(e.target.value))}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
              >
                {runs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {MONTH_NAMES[r.month - 1]} {r.year} ({r.status})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300">
          {error}
        </div>
      )}

      {activeRun && (
        <div className="space-y-4">
          {/* Active Run Summary & Bulk Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <div className="text-xs text-gray-500">Pay Period</div>
                <div className="text-lg font-extrabold text-gray-900 dark:text-white">
                  {MONTH_NAMES[activeRun.month - 1]} {activeRun.year}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Gross Payroll</div>
                <div className="text-lg font-bold">{formatINR(activeRun.totalGross)}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Deductions</div>
                <div className="text-lg font-bold text-red-600 dark:text-red-400">
                  {formatINR(activeRun.totalDeductions)}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Net Payable</div>
                <div className="text-lg font-extrabold text-[#1D523B] dark:text-[#7AC93B]">
                  {formatINR(activeRun.totalNet)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeRun.status === 'DRAFT' ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleFinalize}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#1D523B] px-4 py-2 text-xs font-bold text-[#1D523B] hover:bg-[#1D523B]/10 dark:border-[#7AC93B] dark:text-[#7AC93B]"
                >
                  <CheckCircle2 className="h-4 w-4" /> Finalize Payroll
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  <Lock className="h-3.5 w-3.5" /> FINALIZED
                </span>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={handleEmailAll}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" /> Email All Payslips
              </button>
            </div>
          </div>

          {/* Payslips Grid */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-[#1f3d30] dark:bg-[#0c1d16]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-200 bg-gray-50 font-semibold uppercase tracking-wider text-gray-500 dark:border-[#1f3d30] dark:bg-[#091610] dark:text-emerald-200/70">
                  <tr>
                    <th className="px-3.5 py-3">Employee</th>
                    <th className="px-3.5 py-3">LOP Days</th>
                    <th className="px-3.5 py-3">Bonus (₹)</th>
                    <th className="px-3.5 py-3">Reimb. (₹)</th>
                    <th className="px-3.5 py-3">TDS (₹)</th>
                    <th className="px-3.5 py-3">Gross</th>
                    <th className="px-3.5 py-3">Deductions</th>
                    <th className="px-3.5 py-3">Net Pay</th>
                    <th className="px-3.5 py-3">Email</th>
                    <th className="px-3.5 py-3 text-right">Payslip Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#193328]">
                  {activeRun.payslips.map((p) => {
                    const ed = getRowEdit(p);
                    const locked = activeRun.status === 'FINALIZED';
                    return (
                      <tr key={p.id} className="hover:bg-gray-50/50 dark:hover:bg-[#10261d]">
                        <td className="px-3.5 py-3">
                          <div className="font-bold text-gray-900 dark:text-white">
                            {p.employee.fullName}
                          </div>
                          <div className="text-[11px] text-gray-500">
                            {p.employee.empCode} &bull; Paid {p.paidDays}/{p.workingDays}d
                          </div>
                        </td>
                        <td className="px-3.5 py-3">
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            disabled={locked}
                            value={ed.lopDays}
                            onChange={(e) =>
                              setEdits({
                                ...edits,
                                [p.id]: { ...ed, lopDays: Number(e.target.value) },
                              })
                            }
                            className="w-16 rounded border border-gray-300 px-2 py-1 disabled:opacity-50 dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                          />
                        </td>
                        <td className="px-3.5 py-3">
                          <input
                            type="number"
                            min={0}
                            disabled={locked}
                            value={ed.bonus}
                            onChange={(e) =>
                              setEdits({
                                ...edits,
                                [p.id]: { ...ed, bonus: Number(e.target.value) },
                              })
                            }
                            className="w-20 rounded border border-gray-300 px-2 py-1 disabled:opacity-50 dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                          />
                        </td>
                        <td className="px-3.5 py-3">
                          <input
                            type="number"
                            min={0}
                            disabled={locked}
                            value={ed.reimbursement}
                            onChange={(e) =>
                              setEdits({
                                ...edits,
                                [p.id]: { ...ed, reimbursement: Number(e.target.value) },
                              })
                            }
                            className="w-20 rounded border border-gray-300 px-2 py-1 disabled:opacity-50 dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                          />
                        </td>
                        <td className="px-3.5 py-3">
                          <input
                            type="number"
                            min={0}
                            disabled={locked}
                            value={ed.tds}
                            onChange={(e) =>
                              setEdits({
                                ...edits,
                                [p.id]: { ...ed, tds: Number(e.target.value) },
                              })
                            }
                            className="w-20 rounded border border-gray-300 px-2 py-1 disabled:opacity-50 dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                          />
                        </td>
                        <td className="px-3.5 py-3 font-semibold">{formatINR(p.grossEarnings)}</td>
                        <td className="px-3.5 py-3 text-red-600 dark:text-red-400">
                          {formatINR(p.totalDeductions)}
                        </td>
                        <td className="px-3.5 py-3 font-extrabold text-[#1D523B] dark:text-[#7AC93B]">
                          {formatINR(p.netSalary)}
                        </td>
                        <td className="px-3.5 py-3">
                          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-[#173327] dark:text-emerald-200">
                            {p.emailStatus}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            {!locked && (
                              <button
                                type="button"
                                onClick={() => handleSavePayslipRow(p)}
                                title="Save Adjustments"
                                className="rounded border border-gray-200 p-1.5 hover:bg-gray-100 dark:border-[#244838] dark:hover:bg-[#163427]"
                              >
                                <Save className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenPayslipStudio(p.id)}
                              title="View Coded Payslip Template"
                              className="rounded border border-gray-200 p-1.5 hover:bg-gray-100 dark:border-[#244838] dark:hover:bg-[#163427]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                apiDownloadBlob(
                                  `/accountant/payslips/${p.id}/pdf`,
                                  `FuelCab-Payslip-${p.employee.empCode}-${p.year}-${String(p.month).padStart(2, '0')}.pdf`
                                )
                              }
                              title="Download PDF"
                              className="rounded border border-gray-200 p-1.5 hover:bg-gray-100 dark:border-[#244838] dark:hover:bg-[#163427]"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEmailSingle(p)}
                              title="Email Payslip"
                              className="inline-flex items-center gap-1 rounded bg-[#1D523B] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#153f2d]"
                            >
                              <Mail className="h-3 w-3" /> Email
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
