import React, { useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { Employee } from '../../shared/types';

const EMPTY_FORM = {
  empCode: '',
  fullName: '',
  email: '',
  phone: '',
  department: 'Fleet & Logistics',
  designation: '',
  managerName: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  employmentType: 'FULL_TIME' as 'FULL_TIME' | 'CONTRACT',
  status: 'ACTIVE' as 'ACTIVE' | 'ON_LEAVE' | 'INACTIVE',
  bankName: '',
  bankAccountNo: '',
  ifscCode: '',
  panNumber: '',
  uanNumber: '',
};

export function HrEmployeesTab({
  employees,
  onReload,
}: {
  employees: Employee[];
  onReload: () => void;
}) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = employees.filter((e) => {
    const q = search.toLowerCase();
    return (
      e.fullName.toLowerCase().includes(q) ||
      e.empCode.toLowerCase().includes(q) ||
      e.department.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q)
    );
  });

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, empCode: `FC-${101 + employees.length}` });
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (emp: Employee) => {
    setEditingId(emp.id);
    setForm({
      empCode: emp.empCode,
      fullName: emp.fullName,
      email: emp.email,
      phone: emp.phone,
      department: emp.department,
      designation: emp.designation,
      managerName: emp.managerName || '',
      joiningDate: emp.joiningDate.slice(0, 10),
      employmentType: emp.employmentType,
      status: emp.status,
      bankName: emp.bankName || '',
      bankAccountNo: emp.bankAccountNo || '',
      ifscCode: emp.ifscCode || '',
      panNumber: emp.panNumber || '',
      uanNumber: emp.uanNumber || '',
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingId) {
        await apiFetch(`/hr/employees/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch('/hr/employees', {
          method: 'POST',
          body: JSON.stringify(form),
        });
      }
      setModalOpen(false);
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save employee');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (emp: Employee) => {
    if (!window.confirm(`Remove ${emp.fullName} (${emp.empCode})? This removes their HR & leave records.`)) {
      return;
    }
    await apiFetch(`/hr/employees/${emp.id}`, { method: 'DELETE' });
    onReload();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, code, department..."
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pr-4 pl-10 text-sm outline-none focus:border-[#1D523B] dark:border-[#1f3d30] dark:bg-[#0c1d16] dark:text-white"
          />
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1D523B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#153f2d]"
        >
          <Plus className="h-4 w-4" /> Add Employee
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-[#1f3d30] dark:bg-[#0c1d16]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-[#1f3d30] dark:bg-[#091610] dark:text-emerald-200/70">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Employee</th>
                <th className="px-4 py-3.5">Department &amp; Role</th>
                <th className="px-4 py-3.5">Joining Date</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#193328]">
              {filtered.map((emp) => (
                <tr key={emp.id} className="hover:bg-gray-50/60 dark:hover:bg-[#10261d]">
                  <td className="px-4 py-3.5 font-bold text-[#1D523B] dark:text-[#7AC93B]">
                    {emp.empCode}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-gray-900 dark:text-white">{emp.fullName}</div>
                    <div className="text-xs text-gray-500 dark:text-emerald-200/60">
                      {emp.email} &bull; {emp.phone}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-gray-800 dark:text-emerald-100">
                      {emp.department}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-emerald-200/60">
                      {emp.designation}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-gray-600 dark:text-emerald-200/80">
                    {emp.joiningDate.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        emp.status === 'ACTIVE'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : emp.status === 'ON_LEAVE'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                      }`}
                    >
                      {emp.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(emp)}
                        className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100 dark:border-[#244838] dark:text-emerald-200 dark:hover:bg-[#163427]"
                        title="Edit Employee"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(emp)}
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/50"
                        title="Remove Employee"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-[#1f3d30] dark:bg-[#0c1d16]">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {editingId ? 'Edit Employee' : 'Add New FuelCab Employee'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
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
                  Employee Code *
                </label>
                <input
                  required
                  value={form.empCode}
                  onChange={(e) => setForm({ ...form, empCode: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Full Name *
                </label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Work Email *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Phone *
                </label>
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Department *
                </label>
                <input
                  required
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Designation *
                </label>
                <input
                  required
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Joining Date *
                </label>
                <input
                  type="date"
                  required
                  value={form.joiningDate}
                  onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="ON_LEAVE">ON_LEAVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Bank Name
                </label>
                <input
                  value={form.bankName}
                  onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  Bank Account No
                </label>
                <input
                  value={form.bankAccountNo}
                  onChange={(e) => setForm({ ...form, bankAccountNo: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  IFSC Code
                </label>
                <input
                  value={form.ifscCode}
                  onChange={(e) => setForm({ ...form, ifscCode: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-emerald-200/80">
                  PAN / UAN
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="PAN"
                    value={form.panNumber}
                    onChange={(e) => setForm({ ...form, panNumber: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                  />
                  <input
                    placeholder="UAN"
                    value={form.uanNumber}
                    onChange={(e) => setForm({ ...form, uanNumber: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-[#244838] dark:bg-[#091610] dark:text-white"
                  />
                </div>
              </div>

              <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 dark:border-[#244838] dark:text-emerald-100 dark:hover:bg-[#163427]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#1D523B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#153f2d] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Employee' : 'Create Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
