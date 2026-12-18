import { useCallback, useEffect, useState } from 'react';
import {
  Banknote,
  FileSpreadsheet,
  FileText,
  Landmark,
  LayoutDashboard,
  ReceiptIndianRupee,
} from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { Employee, ExpenseClaim, PayrollRun } from '../../shared/types';
import { AccountantExpensesTab } from './AccountantExpensesTab';
import { AccountantOverviewData, AccountantOverviewTab } from './AccountantOverviewTab';
import { AccountantPayrollTab } from './AccountantPayrollTab';
import { AccountantPayslipStudioTab } from './AccountantPayslipStudioTab';
import { AccountantReportsTab } from './AccountantReportsTab';
import { AccountantSalariesTab } from './AccountantSalariesTab';

type AccTab = 'overview' | 'salaries' | 'payroll' | 'studio' | 'expenses' | 'reports';

const NAV_ITEMS: Array<{ id: AccTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Finance Overview', icon: LayoutDashboard },
  { id: 'salaries', label: 'Salary Structures', icon: Banknote },
  { id: 'payroll', label: 'Payroll & Payslips', icon: FileSpreadsheet },
  { id: 'studio', label: 'Payslip Studio', icon: FileText },
  { id: 'expenses', label: 'Expense Claims', icon: ReceiptIndianRupee },
  { id: 'reports', label: 'Statutory & Payouts', icon: Landmark },
];

export function AccountantModuleShell() {
  const [activeTab, setActiveTab] = useState<AccTab>('overview');
  const [overview, setOverview] = useState<AccountantOverviewData | null>(null);
  const [salaries, setSalaries] = useState<Employee[]>([]);
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [expenses, setExpenses] = useState<ExpenseClaim[]>([]);
  const [studioPayslipId, setStudioPayslipId] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setLoadError(null);
      const [ov, sal, pr, exp] = await Promise.all([
        apiFetch<AccountantOverviewData>('/accountant/overview'),
        apiFetch<Employee[]>('/accountant/salaries'),
        apiFetch<PayrollRun[]>('/accountant/payroll'),
        apiFetch<ExpenseClaim[]>('/accountant/expenses'),
      ]);
      setOverview(ov);
      setSalaries(sal);
      setRuns(pr);
      setExpenses(exp);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load Accountant data.');
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openStudioFor = (payslipId: number) => {
    setStudioPayslipId(payslipId);
    setActiveTab('studio');
  };

  return (
    <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 md:grid-cols-12 md:px-8">
      {/* Accountant Dedicated Navigation */}
      <aside className="md:col-span-3 lg:col-span-2">
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
          <div className="mb-2 px-2.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
            Accountant Mgmt
          </div>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition ${
                    active
                      ? 'bg-[#1D523B] text-white'
                      : 'text-gray-700 hover:bg-gray-100 dark:text-emerald-100/80 dark:hover:bg-[#142d22]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Accountant Content Area */}
      <section className="md:col-span-9 lg:col-span-10">
        {loadError && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={loadAll}
              className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        )}
        {activeTab === 'overview' && (
          <AccountantOverviewTab data={overview} onNavigate={setActiveTab} />
        )}
        {activeTab === 'salaries' && (
          <AccountantSalariesTab employees={salaries} onReload={loadAll} />
        )}
        {activeTab === 'payroll' && (
          <AccountantPayrollTab
            runs={runs}
            onReload={loadAll}
            onOpenPayslipStudio={openStudioFor}
          />
        )}
        {activeTab === 'studio' && (
          <AccountantPayslipStudioTab
            runs={runs}
            initialPayslipId={studioPayslipId}
            onReload={loadAll}
          />
        )}
        {activeTab === 'expenses' && (
          <AccountantExpensesTab claims={expenses} employees={salaries} onReload={loadAll} />
        )}
        {activeTab === 'reports' && <AccountantReportsTab />}
      </section>
    </div>
  );
}
