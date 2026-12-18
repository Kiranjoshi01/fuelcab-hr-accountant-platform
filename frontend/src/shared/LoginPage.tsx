import React, { useState } from 'react';
import { ArrowRight, Calculator, Eye, EyeOff, Lock, Mail, Moon, ShieldCheck, Sun, Users } from 'lucide-react';
import { useAuth } from './AuthContext';
import { FuelCabLogo } from './FuelCabLogo';
import { useTheme } from './ThemeContext';

const DEMO_ACCOUNTS = [
  {
    label: 'Admin (HR + Accounts)',
    email: 'admin@fuelcab.com',
    password: 'FuelCab@2026',
  },
  {
    label: 'HR Lead Only',
    email: 'hr@fuelcab.com',
    password: 'HrFuelCab@2026',
  },
  {
    label: 'Accountant Only',
    email: 'accounts@fuelcab.com',
    password: 'AccFuelCab@2026',
  },
];

export function LoginPage() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState('admin@fuelcab.com');
  const [password, setPassword] = useState('FuelCab@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f9fafb] text-gray-900 dark:bg-[#07110d] dark:text-emerald-50">
      {/* Top Bar */}
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-6">
        <FuelCabLogo />
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-[#1f3d30] dark:bg-[#0f241b] dark:text-emerald-100 dark:hover:bg-[#163427]"
        >
          {theme === 'light' ? (
            <>
              <Moon className="h-4 w-4" /> Dark Mode
            </>
          ) : (
            <>
              <Sun className="h-4 w-4 text-amber-400" /> Light Mode
            </>
          )}
        </button>
      </div>

      {/* Main Split Card */}
      <main className="mx-auto grid max-w-6xl gap-8 px-6 py-8 lg:grid-cols-12 lg:items-center lg:py-14">
        {/* Brand Overview Left Panel */}
        <section className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#1D523B]/20 bg-[#1D523B]/10 px-3.5 py-1.5 text-xs font-semibold text-[#1D523B] dark:border-[#7AC93B]/30 dark:bg-[#7AC93B]/10 dark:text-[#7AC93B]">
            <ShieldCheck className="h-4 w-4" />
            FuelCab Internal Operations Suite
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-950 dark:text-white sm:text-4xl">
            Unified <span className="text-[#1D523B] dark:text-[#7AC93B]">HR</span> &amp;{' '}
            <span className="text-[#F97316]">Accountant</span> Management Platform
          </h1>
          <p className="text-base leading-relaxed text-gray-600 dark:text-emerald-100/75">
            Sign in to switch seamlessly between People &amp; Leave Operations and Payroll &amp;
            Payslip Accounting—backed by MySQL and automated last-Saturday monthly reporting.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
              <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#1D523B]/10 text-[#1D523B] dark:bg-[#7AC93B]/15 dark:text-[#7AC93B]">
                <Users className="h-5 w-5" />
              </div>
              <h2 className="font-bold text-gray-900 dark:text-white">HR Management</h2>
              <p className="mt-1 text-xs text-gray-600 dark:text-emerald-100/70">
                Employee directory, toggleable leave types &amp; rules, approvals, and last-Saturday
                automated leave summary emails.
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1f3d30] dark:bg-[#0c1d16]">
              <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#F97316]/10 text-[#F97316]">
                <Calculator className="h-5 w-5" />
              </div>
              <h2 className="font-bold text-gray-900 dark:text-white">Accountant Management</h2>
              <p className="mt-1 text-xs text-gray-600 dark:text-emerald-100/70">
                Salary structures, monthly payroll runs, coded HTML &amp; PDF payslip templates,
                expense claims, and email delivery.
              </p>
            </div>
          </div>
        </section>

        {/* Login Form Card */}
        <section className="lg:col-span-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-[#1f3d30] dark:bg-[#0c1d16] sm:p-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Sign in to FuelCab</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-emerald-100/70">
              Enter your FuelCab corporate credentials to continue.
            </p>

            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-emerald-100">
                  Corporate Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-gray-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@fuelcab.com"
                    className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pr-4 pl-10 text-sm outline-none transition focus:border-[#1D523B] focus:ring-2 focus:ring-[#1D523B]/20 dark:border-[#244838] dark:bg-[#091610] dark:text-white dark:focus:border-[#7AC93B]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-emerald-100">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pr-11 pl-10 text-sm outline-none transition focus:border-[#1D523B] focus:ring-2 focus:ring-[#1D523B]/20 dark:border-[#244838] dark:bg-[#091610] dark:text-white dark:focus:border-[#7AC93B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-2 right-2.5 rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-[#163427] dark:hover:text-emerald-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D523B] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#153f2d] disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Sign In to Dashboard'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Quick-fill seeded accounts */}
            <div className="mt-6 border-t border-gray-200 pt-5 dark:border-[#1f3d30]">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-emerald-200/60">
                Quick-Fill Seeded Test Accounts
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.password);
                      setError(null);
                    }}
                    className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-[#1D523B] hover:text-[#1D523B] dark:border-[#244838] dark:bg-[#091610] dark:text-emerald-100 dark:hover:border-[#7AC93B]"
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
