import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { Button } from '@/components/ui/button';
import { Zap, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';

function NavItem({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'text-sm px-3 py-1.5 rounded-md transition-colors',
          isActive
            ? 'bg-white/15 text-white font-medium'
            : 'text-slate-300 hover:text-white hover:bg-white/10'
        )
      }
    >
      {children}
    </NavLink>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const { role, plantName, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <NavLink to="/" className="flex items-center gap-2 font-semibold text-white mr-2">
            <Zap className="size-4 text-yellow-400" />
            <span className="hidden sm:inline">Energy Market</span>
          </NavLink>

          <nav className="flex items-center gap-1">
            {role === 'NSO_ADMIN' && (
              <>
                <NavItem to="/nso/dashboard">Dashboard</NavItem>
                <NavItem to="/nso/schedule/new">Publish Schedule</NavItem>
                <NavItem to="/nso/users">Plants & Users</NavItem>
                <NavItem to="/nso/reports/daily">Daily Report</NavItem>
                <NavItem to="/nso/reports/monthly">Monthly Report</NavItem>
              </>
            )}
            {role === 'PLANT_OPERATOR' && (
              <>
                <NavItem to="/plant/dashboard">Dashboard</NavItem>
                <NavItem to="/plant/reports/daily">Daily Report</NavItem>
                <NavItem to="/plant/reports/monthly">Monthly Report</NavItem>
                <NavItem to="/plant/settings">Settings</NavItem>
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-400 hidden sm:inline">
            {role === 'PLANT_OPERATOR' ? plantName : 'NSO Admin'}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-slate-300 hover:text-white hover:bg-white/10 gap-1.5"
          >
            <LogOut className="size-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </Button>
        </div>
      </header>

      <main className="flex-1 px-4 py-6 max-w-5xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
