import { Banknote, Calculator, FileSpreadsheet, ReceiptIndianRupee, Wallet } from 'lucide-react';
import { formatINR, MONTH_NAMES } from '../../shared/api';
import { PayrollRun } from '../../shared/types';

export interface AccountantOverviewData {
  metrics: {
    configuredSalaries: number;
    annualPayrollBudget: number;
    latestNetPayout: number;
    latestGrossPayout: number;
    latestDeductions: number;
    pendingExpenseClaims: number;
    approvedReimbursementsTotal: number;
  };
  recentRuns: PayrollRun[];
}

export function AccountantOverviewTab({
  data,
  onNavigate,
}: {
  data: AccountantOverviewData | null;
  onNavigate: (tab: any) => void;
}) {
  if (!data) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-sm text-gray-500 dark:border-[#1f3d30] dark:bg-[#0c1d16] dark:text-emerald-200/70">
        Loading Accountant dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-emerald-200/60">
            <span>Annual CTC Budget</span>
            <Wallet className="h-4 w-4 text-[#1D523B] dark:text-[#7AC93B]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-gray-900 dark:text-white">
            {formatINR(data.metrics.annualPayrollBudget)}
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-emerald-200/70">
            {data.metrics.configuredSalaries} configured salary structures
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-emerald-200/60">
            <span>Latest Net Payroll</span>
            <Banknote className="h-4 w-4 text-[#1D523B] dark:text-[#7AC93B]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#1D523B] dark:text-[#7AC93B]">
            {formatINR(data.metrics.latestNetPayout)}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('payroll')}
            className="mt-1 text-xs font-semibold text-[#1D523B] hover:underline dark:text-[#7AC93B]"
          >
            Open payroll &amp; payslips &rarr;
          </button>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-emerald-200/60">
            <span>Latest Deductions</span>
            <Calculator className="h-4 w-4 text-[#F97316]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-gray-900 dark:text-white">
            {formatINR(data.metrics.latestDeductions)}
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-emerald-200/70">
            PF, ESI, PT, TDS &amp; LOP
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-emerald-200/60">
            <span>Pending Expense Claims</span>
            <ReceiptIndianRupee className="h-4 w-4 text-[#F97316]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#F97316]">
            {data.metrics.pendingExpenseClaims}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="mt-1 text-xs font-semibold text-[#1D523B] hover:underline dark:text-[#7AC93B]"
          >
            Review reimbursements &rarr;
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-[#1D523B] dark:text-[#7AC93B]" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Recent Monthly Payroll Runs
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('payroll')}
            className="rounded-xl bg-[#1D523B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#153f2d]"
          >
            Run Monthly Payroll
          </button>
        </div>

        {data.recentRuns.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-emerald-200/70">
            No payroll runs generated yet. Click &ldquo;Run Monthly Payroll&rdquo; to generate this
            month&rsquo;s payroll and payslips.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-[#1f3d30] dark:text-emerald-200/60">
                <tr>
                  <th className="py-2.5 pr-4">Period</th>
                  <th className="py-2.5 pr-4">Employees</th>
                  <th className="py-2.5 pr-4">Gross Earnings</th>
                  <th className="py-2.5 pr-4">Total Deductions</th>
                  <th className="py-2.5 pr-4">Net Payable</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#193328]">
                {data.recentRuns.map((run) => (
                  <tr key={run.id}>
                    <td className="py-3 pr-4 font-bold">
                      {MONTH_NAMES[run.month - 1]} {run.year}
                    </td>
                    <td className="py-3 pr-4">{run.employeeCount}</td>
                    <td className="py-3 pr-4">{formatINR(run.totalGross)}</td>
                    <td className="py-3 pr-4 text-red-600 dark:text-red-400">
                      {formatINR(run.totalDeductions)}
                    </td>
                    <td className="py-3 pr-4 font-bold text-[#1D523B] dark:text-[#7AC93B]">
                      {formatINR(run.totalNet)}
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          run.status === 'FINALIZED'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {run.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
