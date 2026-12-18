import { useEffect, useState } from 'react';
import { Download, Mail, Printer } from 'lucide-react';
import { apiDownloadBlob, apiFetch, MONTH_NAMES } from '../../shared/api';
import { PayrollRun } from '../../shared/types';

export function AccountantPayslipStudioTab({
  runs,
  initialPayslipId,
  onReload,
}: {
  runs: PayrollRun[];
  initialPayslipId: number | null;
  onReload: () => void;
}) {
  const allPayslips = runs.flatMap((r) => r.payslips);
  const [selectedId, setSelectedId] = useState<number | null>(
    initialPayslipId ?? allPayslips[0]?.id ?? null
  );
  const [htmlDoc, setHtmlDoc] = useState<string>('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialPayslipId) setSelectedId(initialPayslipId);
  }, [initialPayslipId]);

  useEffect(() => {
    if (!selectedId) {
      setHtmlDoc('');
      return;
    }
    setError(null);
    apiFetch<string>(`/accountant/payslips/${selectedId}/html`)
      .then(setHtmlDoc)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load payslip HTML'));
  }, [selectedId]);

  const current = allPayslips.find((p) => p.id === selectedId) || null;

  const handleEmail = async () => {
    if (!current) return;
    setNotice(null);
    setError(null);
    try {
      const res = await apiFetch<{ employee: string; email: string; status: string }>(
        `/accountant/payslips/${current.id}/email`,
        { method: 'POST' }
      );
      setNotice(`Payslip sent to ${res.employee} (${res.email}) — ${res.status}`);
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to email payslip');
    }
  };

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=900,height=780');
    if (win && htmlDoc) {
      win.document.write(htmlDoc);
      win.document.close();
      win.focus();
      win.print();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-bold text-gray-900 dark:text-white">
            Coded Payslip Template Preview
          </span>
          <select
            value={selectedId || ''}
            onChange={(e) => setSelectedId(Number(e.target.value))}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
          >
            {allPayslips.length === 0 && <option value="">Generate a payroll run first</option>}
            {allPayslips.map((p) => (
              <option key={p.id} value={p.id}>
                {MONTH_NAMES[p.month - 1]} {p.year} — {p.employee.empCode} ({p.employee.fullName})
              </option>
            ))}
          </select>
        </div>

        {current && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold hover:bg-gray-100 dark:border-[#244838] dark:text-emerald-100 dark:hover:bg-[#163427]"
            >
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
            <button
              type="button"
              onClick={() =>
                apiDownloadBlob(
                  `/accountant/payslips/${current.id}/pdf`,
                  `FuelCab-Payslip-${current.employee.empCode}-${current.year}-${String(current.month).padStart(2, '0')}.pdf`
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold hover:bg-gray-100 dark:border-[#244838] dark:text-emerald-100 dark:hover:bg-[#163427]"
            >
              <Download className="h-3.5 w-3.5" /> Download PDF
            </button>
            <button
              type="button"
              onClick={handleEmail}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D523B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#153f2d]"
            >
              <Mail className="h-3.5 w-3.5" /> Email Payslip
            </button>
          </div>
        )}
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

      {htmlDoc ? (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-100 p-4 dark:border-[#1f3d30] dark:bg-[#091610]">
          <iframe
            title="Coded FuelCab Payslip Template"
            srcDoc={htmlDoc}
            className="h-[740px] w-full rounded-lg border border-gray-200 bg-white"
          />
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
          Generate a monthly payroll run in &ldquo;Payroll &amp; Payslips&rdquo; to preview,
          download PDF, and email coded payslips.
        </div>
      )}
    </div>
  );
}
