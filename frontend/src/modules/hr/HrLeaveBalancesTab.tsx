import { useState } from 'react';
import { RefreshCw, Save } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { LeaveBalance } from '../../shared/types';

export function HrLeaveBalancesTab({
  balances,
  year,
  onReload,
}: {
  balances: LeaveBalance[];
  year: number;
  onReload: () => void;
}) {
  const [empFilter, setEmpFilter] = useState('ALL');
  const [edits, setEdits] = useState<Record<number, { allocated: number; carriedForward: number; used: number }>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const uniqueEmployees = Array.from(
    new Map(balances.map((b) => [b.employee.id, b.employee])).values()
  );

  const visible = balances.filter(
    (b) => b.leaveType.enabled && (empFilter === 'ALL' || String(b.employeeId) === empFilter)
  );

  const getValues = (b: LeaveBalance) =>
    edits[b.id] ?? {
      allocated: b.allocated,
      carriedForward: b.carriedForward,
      used: b.used,
    };

  const handleSave = async (b: LeaveBalance) => {
    setSavingId(b.id);
    setError(null);
    try {
      const val = getValues(b);
      await apiFetch(`/hr/leave-balances/${b.id}`, {
        method: 'PUT',
        body: JSON.stringify(val),
      });
      setEdits((prev) => {
        const next = { ...prev };
        delete next[b.id];
        return next;
      });
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update leave balance');
    } finally {
      setSavingId(null);
    }
  };

  const handleSync = async () => {
    setError(null);
    try {
      await apiFetch('/hr/leave-balances/sync', {
        method: 'POST',
        body: JSON.stringify({ year }),
      });
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sync balances');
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
        <div className="flex items-center gap-3">
          <select
            value={empFilter}
            onChange={(e) => setEmpFilter(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium dark:border-[#1f3d30] dark:bg-[#0c1d16] dark:text-white"
          >
            <option value="ALL">All Employees ({year})</option>
            {uniqueEmployees.map((emp) => (
              <option key={emp.id} value={String(emp.id)}>
                {emp.empCode} — {emp.fullName}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleSync}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 dark:border-[#1f3d30] dark:bg-[#0c1d16] dark:text-emerald-100 dark:hover:bg-[#163427]"
        >
          <RefreshCw className="h-4 w-4" /> Sync Balances ({year})
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-[#1f3d30] dark:bg-[#0c1d16]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-[#1f3d30] dark:bg-[#091610] dark:text-emerald-200/70">
              <tr>
                <th className="px-4 py-3.5">Employee</th>
                <th className="px-4 py-3.5">Leave Type</th>
                <th className="px-4 py-3.5">Allocated</th>
                <th className="px-4 py-3.5">Carry Fwd</th>
                <th className="px-4 py-3.5">Used</th>
                <th className="px-4 py-3.5">Pending</th>
                <th className="px-4 py-3.5">Remaining</th>
                <th className="px-4 py-3.5 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#193328]">
              {visible.map((b) => {
                const v = getValues(b);
                const remaining = Math.max(0, v.allocated + v.carriedForward - v.used - b.pending);
                return (
                  <tr key={b.id} className="hover:bg-gray-50/50 dark:hover:bg-[#10261d]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-gray-900 dark:text-white">
                        {b.employee.fullName}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-emerald-200/60">
                        {b.employee.empCode}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-emerald-100">
                      {b.leaveType.name} ({b.leaveType.code})
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        value={v.allocated}
                        onChange={(e) =>
                          setEdits({
                            ...edits,
                            [b.id]: { ...v, allocated: Number(e.target.value) },
                          })
                        }
                        className="w-20 rounded-lg border border-gray-300 px-2 py-1 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        value={v.carriedForward}
                        onChange={(e) =>
                          setEdits({
                            ...edits,
                            [b.id]: { ...v, carriedForward: Number(e.target.value) },
                          })
                        }
                        className="w-20 rounded-lg border border-gray-300 px-2 py-1 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        value={v.used}
                        onChange={(e) =>
                          setEdits({
                            ...edits,
                            [b.id]: { ...v, used: Number(e.target.value) },
                          })
                        }
                        className="w-20 rounded-lg border border-gray-300 px-2 py-1 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                      />
                    </td>
                    <td className="px-4 py-3 text-amber-600 dark:text-amber-400">{b.pending}</td>
                    <td className="px-4 py-3 font-extrabold text-[#1D523B] dark:text-[#7AC93B]">
                      {remaining}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={savingId === b.id}
                        onClick={() => handleSave(b)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1D523B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#153f2d]"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {savingId === b.id ? '...' : 'Save'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
