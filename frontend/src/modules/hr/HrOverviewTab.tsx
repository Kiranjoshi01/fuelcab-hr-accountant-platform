import { CalendarCheck2, CalendarClock, CheckCircle2, Clock3, Users, XCircle } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { Holiday, HrSettings, LeaveRequest } from '../../shared/types';

export interface HrOverviewData {
  metrics: {
    totalEmployees: number;
    activeEmployees: number;
    pendingRequests: number;
    approvedThisMonth: number;
    enabledLeaveTypes: number;
    totalLeaveTypes: number;
  };
  recentRequests: LeaveRequest[];
  upcomingHolidays: Holiday[];
  scheduler: {
    settings: HrSettings | null;
    upcomingLastSaturdays: Array<{ month: number; year: number; label: string; isoDate: string }>;
  };
}

export function HrOverviewTab({
  data,
  onNavigate,
  onRefresh,
}: {
  data: HrOverviewData | null;
  onNavigate: (tab: any) => void;
  onRefresh: () => void;
}) {
  if (!data) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-sm text-gray-500 dark:border-[#1f3d30] dark:bg-[#0c1d16] dark:text-emerald-200/70">
        Loading HR dashboard...
      </div>
    );
  }

  const handleQuickReview = async (id: number, action: 'APPROVED' | 'REJECTED') => {
    await apiFetch(`/hr/leave-requests/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    });
    onRefresh();
  };

  const nextSaturday = data.scheduler.upcomingLastSaturdays[0];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-emerald-200/60">
            <span>Active Employees</span>
            <Users className="h-4 w-4 text-[#1D523B] dark:text-[#7AC93B]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-gray-900 dark:text-white">
            {data.metrics.activeEmployees}
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-emerald-200/70">
            Out of {data.metrics.totalEmployees} total staff records
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-emerald-200/60">
            <span>Pending Approvals</span>
            <Clock3 className="h-4 w-4 text-[#F97316]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#F97316]">
            {data.metrics.pendingRequests}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('requests')}
            className="mt-1 text-xs font-semibold text-[#1D523B] hover:underline dark:text-[#7AC93B]"
          >
            Review leave queue &rarr;
          </button>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-emerald-200/60">
            <span>Enabled Leave Types</span>
            <CalendarCheck2 className="h-4 w-4 text-[#1D523B] dark:text-[#7AC93B]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-gray-900 dark:text-white">
            {data.metrics.enabledLeaveTypes}
            <span className="text-base font-medium text-gray-400">
              /{data.metrics.totalLeaveTypes}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('leave-types')}
            className="mt-1 text-xs font-semibold text-[#1D523B] hover:underline dark:text-[#7AC93B]"
          >
            Configure checkboxes &amp; rules &rarr;
          </button>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-emerald-200/60">
            <span>Next Summary Email</span>
            <CalendarClock className="h-4 w-4 text-[#1D523B] dark:text-[#7AC93B]" />
          </div>
          <div className="mt-2 text-xl font-extrabold text-[#1D523B] dark:text-[#7AC93B]">
            {nextSaturday ? nextSaturday.isoDate : 'Not scheduled'}
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-emerald-200/70">
            Last Saturday &bull; {data.scheduler.settings?.monthlySummaryTime || '10:00'} IST
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Leave Requests */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16] lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Recent Leave Requests
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('requests')}
              className="text-xs font-semibold text-[#1D523B] hover:underline dark:text-[#7AC93B]"
            >
              View all
            </button>
          </div>
          <div className="space-y-3">
            {data.recentRequests.length === 0 ? (
              <p className="text-sm text-gray-500">No leave requests yet.</p>
            ) : (
              data.recentRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-100 bg-gray-50/70 px-4 py-3 dark:border-[#1b352a] dark:bg-[#091610]"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {req.employee.fullName}
                      </span>
                      <span className="rounded bg-gray-200 px-1.5 py-0.5 text-[11px] font-semibold text-gray-700 dark:bg-[#173327] dark:text-emerald-200">
                        {req.leaveType.code}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-emerald-200/70">
                        {req.days} day{req.days === 1 ? '' : 's'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500 dark:text-emerald-200/70">
                      {req.startDate.slice(0, 10)} to {req.endDate.slice(0, 10)}
                      {req.reason ? ` — ${req.reason}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {req.status === 'PENDING' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleQuickReview(req.id, 'APPROVED')}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1D523B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#153f2d]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickReview(req.id, 'REJECTED')}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </>
                    ) : (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          req.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                        }`}
                      >
                        {req.status}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Holidays */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1f3d30] dark:bg-[#0c1d16] lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Upcoming Holidays</h3>
            <button
              type="button"
              onClick={() => onNavigate('scheduler')}
              className="text-xs font-semibold text-[#1D523B] hover:underline dark:text-[#7AC93B]"
            >
              Manage
            </button>
          </div>
          <div className="space-y-2.5">
            {data.upcomingHolidays.length === 0 ? (
              <p className="text-sm text-gray-500">No upcoming holidays this year.</p>
            ) : (
              data.upcomingHolidays.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between rounded-lg border border-gray-100 px-3.5 py-2.5 dark:border-[#1b352a]"
                >
                  <div>
                    <div className="text-sm font-semibold text-gray-900 dark:text-white">
                      {h.name}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-emerald-200/60">{h.type}</div>
                  </div>
                  <span className="rounded-md bg-[#1D523B]/10 px-2.5 py-1 text-xs font-bold text-[#1D523B] dark:bg-[#7AC93B]/15 dark:text-[#7AC93B]">
                    {h.date.slice(0, 10)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
