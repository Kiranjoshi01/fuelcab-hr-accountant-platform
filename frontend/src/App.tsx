import { AccountantModuleShell } from './modules/accountant/AccountantModuleShell';
import { HrModuleShell } from './modules/hr/HrModuleShell';
import { AuthProvider, useAuth } from './shared/AuthContext';
import { Header } from './shared/Header';
import { LoginPage } from './shared/LoginPage';
import { ThemeProvider } from './shared/ThemeContext';

function PlatformRouter() {
  const { user, activeModule, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f9fafb] text-sm font-semibold text-[#1D523B] dark:bg-[#07110d] dark:text-[#7AC93B]">
        Loading FuelCab Platform...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-[#f9fafb] text-gray-900 dark:bg-[#07110d] dark:text-emerald-50">
      <Header />
      <main>
        {activeModule === 'HR' ? <HrModuleShell /> : <AccountantModuleShell />}
      </main>
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PlatformRouter />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
