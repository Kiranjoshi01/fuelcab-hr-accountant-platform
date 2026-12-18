import { useEffect, useState } from 'react';
import { Download, Eye, Mail } from 'lucide-react';
import { apiFetch, formatINR, MONTH_NAMES } from '../../shared/api';
import { EmailPreviewModal } from '../../shared/EmailPreviewModal';
import { EmailLog } from '../../shared/types';

interface StatutoryData {
  run: {
    id: number;
    month: number;
    year: number;
    status: string;
    totalGross: number;
    totalDeductions: number;
    totalNet: number;
  } | null;
  totals: {
    pfEmployeeTotal: number;
    pfEmployerTotal: number;
    esiTotal: number;
    ptTotal: number;
    tdsTotal: number;
  } | null;
  bankPayouts: Array<{
    empCode: string;
    fullName: string;
    bankName: string;
    bankAccountNo: string;
    ifscCode: string;
    netSalary: number;
  }>;
}

export function AccountantReportsTab() {
  const [statutory, setStatutory] = useState<StatutoryData | null>(null);
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [previewEmail, setPreviewEmail] = useState<EmailLog | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<StatutoryData>('/accountant/reports/statutory'),
      apiFetch<EmailLog[]>('/accountant/email-logs'),
    ]).then(([stat, logs]) => {
      setStatutory(stat);
      setEmailLogs(logs);
    });
  }, []);

  const exportCsv = () => {
    if (!statutory?.run) return;
    const header = ['EmpCode', 'EmployeeName', 'BankName', 'AccountNo', 'IFSC', 'NetSalaryINR'];
    const rows = statutory.bankPayouts.map((b) => [
      b.empCode,
      `"${b.fullName}"`,
      `"${b.bankName}"`,
      b.bankAccountNo,
      b.ifscCode,
      b.netSalary.toFixed(2),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FuelCab-Bank-Payout-${statutory.run.year}-${String(statutory.run.month).padStart(2, '0')}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Statutory Summary */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Statutory Compliance &amp; Bank Payout File
            </h3>
            <p className="text-xs text-gray-500 dark:text-emerald-200/70">
              {statutory?.run
                ? `Latest Run: ${MONTH_NAMES[statutory.run.month - 1]} ${statutory.run.year} (${statutory.run.status})`
                : 'Generate a payroll run to view statutory & bank NEFT totals.'}
            </p>
          </div>
          {statutory?.run && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1D523B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#153f2d]"
            >
              <Download className="h-3.5 w-3.5" /> Export Bank Payout CSV
            </button>
          )}
        </div>

        {statutory?.totals && (
          <div className="mb-5 grid gap-3 sm:grid-cols-5">
            <div className="rounded-lg border border-gray-200 p-3 dark:border-[#1f3d30]">
              <div className="text-xs text-gray-500">Employee EPF</div>
              <div className="mt-1 text-base font-bold">{formatINR(statutory.totals.pfEmployeeTotal)}</div>
            </div>
            <div className="rounded-lg border border-gray-200 p-3 dark:border-[#1f3d30]">
              <div className="text-xs text-gray-500">Employer EPF</div>
              <div className="mt-1 text-base font-bold">{formatINR(statutory.totals.pfEmployerTotal)}</div>
            </div>
            <div className="rounded-lg border border-gray-200 p-3 dark:border-[#1f3d30]">
              <div className="text-xs text-gray-500">ESI Total</div>
              <div className="mt-1 text-base font-bold">{formatINR(statutory.totals.esiTotal)}</div>
            </div>
            <div className="rounded-lg border border-gray-200 p-3 dark:border-[#1f3d30]">
              <div className="text-xs text-gray-500">Professional Tax</div>
              <div className="mt-1 text-base font-bold">{formatINR(statutory.totals.ptTotal)}</div>
            </div>
            <div className="rounded-lg border border-gray-200 p-3 dark:border-[#1f3d30]">
              <div className="text-xs text-gray-500">TDS Payable</div>
              <div className="mt-1 text-base font-bold text-[#F97316]">
                {formatINR(statutory.totals.tdsTotal)}
              </div>
            </div>
          </div>
        )}

        {statutory?.bankPayouts && statutory.bankPayouts.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-200 text-gray-500 dark:border-[#1f3d30]">
                <tr>
                  <th className="py-2 pr-3">Emp Code</th>
                  <th className="py-2 pr-3">Beneficiary</th>
                  <th className="py-2 pr-3">Bank</th>
                  <th className="py-2 pr-3">Account No</th>
                  <th className="py-2 pr-3">IFSC</th>
                  <th className="py-2 text-right">Net Transfer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#193328]">
                {statutory.bankPayouts.map((b) => (
                  <tr key={b.empCode}>
                    <td className="py-2.5 pr-3 font-bold">{b.empCode}</td>
                    <td className="py-2.5 pr-3">{b.fullName}</td>
                    <td className="py-2.5 pr-3">{b.bankName}</td>
                    <td className="py-2.5 pr-3 font-mono">{b.bankAccountNo}</td>
                    <td className="py-2.5 pr-3 font-mono">{b.ifscCode}</td>
                    <td className="py-2.5 text-right font-bold text-[#1D523B] dark:text-[#7AC93B]">
                      {formatINR(b.netSalary)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payslip Email Outbox */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
        <div className="mb-3 flex items-center gap-2">
          <Mail className="h-4 w-4 text-[#1D523B] dark:text-[#7AC93B]" />
          <h3 className="text-base font-bold text-gray-900 dark:text-white">
            Payslip Email Outbox
          </h3>
        </div>
        {emailLogs.length === 0 ? (
          <p className="text-sm text-gray-500">
            No payslip emails dispatched yet. Email a payslip from Payroll or Payslip Studio.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-200 text-gray-500 dark:border-[#1f3d30]">
                <tr>
                  <th className="py-2.5 pr-3">Recipient</th>
                  <th className="py-2.5 pr-3">Subject</th>
                  <th className="py-2.5 pr-3">PDF Attachment</th>
                  <th className="py-2.5 pr-3">Status</th>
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
                    <td className="py-2.5 pr-3 text-gray-500">{log.attachmentName || '—'}</td>
                    <td className="py-2.5 pr-3">
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {log.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setPreviewEmail(log)}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 font-semibold hover:bg-gray-100 dark:border-[#244838] dark:hover:bg-[#163427]"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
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
