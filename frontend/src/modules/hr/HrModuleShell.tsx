import { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck2,
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  Scale,
  Users,
} from 'lucide-react';
import { apiFetch } from '../../shared/api';
import {
  Employee,
  Holiday,
  LeaveBalance,
  LeaveRequest,
  LeaveType,
} from '../../shared/types';
import { HrEmployeesTab } from './HrEmployeesTab';
import { HrLeaveBalancesTab } from './HrLeaveBalancesTab';
import { HrLeaveRequestsTab } from './HrLeaveRequestsTab';
import { HrLeaveTypesTab } from './HrLeaveTypesTab';
import { HrOverviewData, HrOverviewTab } from './HrOverviewTab';
import { HrSchedulerTab } from './HrSchedulerTab';

type HrTab = 'overview' | 'employees' | 'leave-types' | 'requests' | 'balances' | 'scheduler';

const NAV_ITEMS: Array<{ id: HrTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'HR Overview', icon: LayoutDashboard },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'leave-types', label: 'Leave Types & Rules', icon: CalendarCheck2 },
  { id: 'requests', label: 'Leave Requests', icon: ClipboardList },
  { id: 'balances', label: 'Leave Balances', icon: Scale },
  { id: 'scheduler', label: 'Holidays & Email Schedule', icon: CalendarClock },
];

export function HrModuleShell() {
  const [activeTab, setActiveTab] = useState<HrTab>('overview');
  const [overview, setOverview] = useState<HrOverviewData | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const year = new Date().getFullYear();

  const loadAll = useCallback(async () => {
    try {
      setLoadError(null);
      const [ov, emp, lt, reqs, bal, hol] = await Promise.all([
        apiFetch<HrOverviewData>('/hr/overview'),
        apiFetch<Employee[]>('/hr/employees'),
        apiFetch<LeaveType[]>('/hr/leave-types'),
        apiFetch<LeaveRequest[]>('/hr/leave-requests'),
        apiFetch<LeaveBalance[]>(`/hr/leave-balances?year=${year}`),
        apiFetch<Holiday[]>('/hr/holidays'),
      ]);
      setOverview(ov);
      setEmployees(emp);
      setLeaveTypes(lt);
      setRequests(reqs);
      setBalances(bal);
      setHolidays(hol);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load HR data.');
    }
  }, [year]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 md:grid-cols-12 md:px-8">
      {/* HR Dedicated Navigation */}
      <aside className="md:col-span-3 lg:col-span-2">
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
          <div className="mb-2 px-2.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-[#1D523B] dark:text-[#7AC93B]">
            HR Management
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

      {/* HR Content Area */}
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
          <HrOverviewTab data={overview} onNavigate={setActiveTab} onRefresh={loadAll} />
        )}
        {activeTab === 'employees' && (
          <HrEmployeesTab employees={employees} onReload={loadAll} />
        )}
        {activeTab === 'leave-types' && (
          <HrLeaveTypesTab leaveTypes={leaveTypes} onReload={loadAll} />
        )}
        {activeTab === 'requests' && (
          <HrLeaveRequestsTab
            requests={requests}
            employees={employees}
            leaveTypes={leaveTypes}
            balances={balances}
            onReload={loadAll}
          />
        )}
        {activeTab === 'balances' && (
          <HrLeaveBalancesTab balances={balances} year={year} onReload={loadAll} />
        )}
        {activeTab === 'scheduler' && (
          <HrSchedulerTab holidays={holidays} onReload={loadAll} />
        )}
      </section>
    </div>
  );
}
