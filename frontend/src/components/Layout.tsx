import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { Button } from '@/components/ui/button';
import { LogOut, Menu, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV: Record<string, { to: string; label: string }[]> = {
  NSO_ADMIN: [
    { to: '/nso/dashboard', label: 'Dashboard' },
    { to: '/nso/schedule/new', label: 'Publish Schedule' },
    { to: '/nso/users', label: 'Plants & Users' },
    { to: '/nso/reports/daily', label: 'Daily Report' },
    { to: '/nso/reports/monthly', label: 'Monthly Report' },
    { to: '/simulation', label: 'Simulation Lab' },
  ],
  PLANT_OPERATOR: [
    { to: '/plant/dashboard', label: 'Dashboard' },
    { to: '/plant/reports/daily', label: 'Daily Report' },
    { to: '/plant/reports/monthly', label: 'Monthly Report' },
    { to: '/plant/settings', label: 'Settings' },
  ],
};

export default function Layout({ children }: { children: React.ReactNode }) {
  const { role, plantName, logout } = useAuthStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const items = role ? NAV[role] : [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-dvh">
      <header className="border-b bg-paper-3">
        <div className="shell flex min-h-14 flex-wrap items-center gap-x-6">
          <NavLink to="/" aria-label="Energy Market, home" className="py-3 font-medium whitespace-nowrap no-underline">
            Energy Market
          </NavLink>
          <button
            type="button"
            className="btn btn-sm btn-ghost ml-auto lg:hidden"
            aria-expanded={open}
            aria-controls="main-nav"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X aria-hidden /> : <Menu aria-hidden />} Menu
          </button>
          <div
            id="main-nav"
            className={cn('w-full flex-col pb-3 lg:flex lg:w-auto lg:flex-1 lg:flex-row lg:items-center lg:pb-0', open ? 'flex' : 'hidden')}
          >
            <nav aria-label="Main" className="flex flex-col lg:flex-row">
              {items.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex h-11 items-center px-3 text-sm font-medium whitespace-nowrap no-underline transition-colors lg:h-14',
                      isActive ? 'bg-paper text-ink lg:shadow-[inset_0_-2px_0_var(--color-accent)]' : 'text-dim hover:text-ink'
                    )
                  }
                >
                  {n.label}
                </NavLink>
              ))}
            </nav>
            <div className="flex items-center justify-between gap-3 pl-3 lg:ml-auto">
              <span className="text-sm text-dim">{role === 'PLANT_OPERATOR' ? plantName : 'NSO Admin'}</span>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut aria-hidden /> Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="shell grid gap-6 pt-8 pb-16 *:min-w-0">{children}</main>
    </div>
  );
}
