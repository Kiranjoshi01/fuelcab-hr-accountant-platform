import {
  Calculator,
  LogOut,
  Moon,
  Sun,
  Users,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { FuelCabLogo } from './FuelCabLogo';
import { useTheme } from './ThemeContext';

export function Header() {
  const { user, allowedModules, activeModule, setActiveModule, logout, smtpConfigured } =
    useAuth();
  const { theme, toggleTheme } = useTheme();

  if (!user) return null;

  const canHr = allowedModules.includes('HR');
  const canAcc = allowedModules.includes('ACCOUNTANT');

  return (
    <header className="sticky top-0 z-30 h-20 border-b border-gray-200 bg-white/95 backdrop-blur dark:border-[#1c382c] dark:bg-[#0a1812]/95">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 md:px-8">
        <div className="flex items-center gap-5">
          <FuelCabLogo />
          <span className="hidden rounded-full border border-[#1D523B]/20 bg-[#1D523B]/5 px-2.5 py-1 text-[11px] font-semibold text-[#1D523B] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 lg:inline-block">
            {smtpConfigured ? 'SMTP Live' : 'In-App Email Outbox Mode'}
          </span>
        </div>

        {/* Center Module Toggle Switcher with Icons */}
        <div
          className="flex items-center rounded-xl border border-gray-200 bg-gray-100/90 p-1 dark:border-[#1f3d30] dark:bg-[#0f241b]"
          role="tablist"
          aria-label="Management Module Switcher"
        >
          <button
            type="button"
            disabled={!canHr}
            onClick={() => setActiveModule('HR')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-all ${
              activeModule === 'HR'
                ? 'bg-[#1D523B] text-white shadow-sm'
                : canHr
                  ? 'text-gray-700 hover:bg-white/70 dark:text-emerald-100/80 dark:hover:bg-[#163427]'
                  : 'cursor-not-allowed text-gray-400 opacity-50 dark:text-gray-600'
            }`}
            title={canHr ? 'Switch to HR Management' : 'HR access restricted for your role'}
          >
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">HR Management</span>
            <span className="sm:hidden">HR</span>
          </button>

          <button
            type="button"
            disabled={!canAcc}
            onClick={() => setActiveModule('ACCOUNTANT')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-all ${
              activeModule === 'ACCOUNTANT'
                ? 'bg-[#1D523B] text-white shadow-sm'
                : canAcc
                  ? 'text-gray-700 hover:bg-white/70 dark:text-emerald-100/80 dark:hover:bg-[#163427]'
                  : 'cursor-not-allowed text-gray-400 opacity-50 dark:text-gray-600'
            }`}
            title={
              canAcc
                ? 'Switch to Accountant Management'
                : 'Accountant access restricted for your role'
            }
          >
            <Calculator className="h-4 w-4" />
            <span className="hidden sm:inline">Accountant Management</span>
            <span className="sm:hidden">Accounts</span>
          </button>
        </div>

        {/* Right Controls: Dark/Light Mode + Profile + Logout */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 transition hover:bg-gray-100 dark:border-[#1f3d30] dark:bg-[#0f241b] dark:text-emerald-100 dark:hover:bg-[#163427]"
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            aria-label="Toggle color theme"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-amber-400" />}
          </button>

          <div className="hidden flex-col items-end text-right md:flex">
            <span className="text-sm font-semibold text-gray-900 dark:text-emerald-50">
              {user.name}
            </span>
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#1D523B] dark:text-[#7AC93B]">
              {user.role}
            </span>
          </div>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 transition hover:bg-gray-100 dark:border-[#1f3d30] dark:bg-[#0f241b] dark:text-emerald-100 dark:hover:bg-[#163427]"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden md:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
