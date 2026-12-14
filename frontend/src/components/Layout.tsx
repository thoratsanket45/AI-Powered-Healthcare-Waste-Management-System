import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, getDashboardPathForRole, getRoleDisplayName } from '../contexts/AuthContext';
import { NotificationBell } from './NotificationBell';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  Sparkles,
  GraduationCap,
  User,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Navigation,
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  title: string;
}

const Layout: React.FC<LayoutProps> = ({ children, title }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const dashboardPath = getDashboardPathForRole(user?.role);
  const fullName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
    : 'User';
  const initials = user
    ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'U'
    : 'U';

  const navItems = [
    {
      label: 'Dashboard',
      to: dashboardPath,
      icon: LayoutDashboard,
      active: location.pathname === dashboardPath,
    },
    {
      label: 'Live Tracking',
      to: '/live-tracking',
      icon: Navigation,
      active: location.pathname === '/live-tracking',
    },
    ...(user?.role === 'medical'
      ? [
          {
            label: 'AI Classifier',
            to: '/ai-recommendations',
            icon: Sparkles,
            active: location.pathname === '/ai-recommendations',
          },
        ]
      : []),
    {
      label: 'Training',
      to: '/learning',
      icon: GraduationCap,
      active: location.pathname.startsWith('/learning'),
    },
    {
      label: 'Profile',
      to: '/profile',
      icon: User,
      active: location.pathname === '/profile',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50/70 flex flex-col">
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Brand & Page Context */}
            <div className="flex items-center gap-4">
              <Link to={dashboardPath} className="flex items-center gap-2.5 group">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 flex items-center justify-center text-white shadow-sm group-hover:shadow-md transition-shadow">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900">
                  AI-Powered Healthcare Waste Management System
                </span>
              </Link>

              <div className="hidden md:flex items-center gap-2.5 pl-3 border-l border-slate-200">
                <span className="text-sm font-medium text-slate-500">{title}</span>
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                      item.active
                        ? 'bg-teal-50 text-teal-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${item.active ? 'text-teal-600' : 'text-slate-400'}`} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* User Pill & Actions */}
            <div className="flex items-center gap-2.5">
              <NotificationBell />
              <div className="hidden sm:flex items-center gap-2.5 pl-3 pr-1.5 py-1 rounded-full bg-slate-100/80 border border-slate-200/70">
                <div className="text-right leading-tight">
                  <p className="text-xs font-semibold text-slate-800">{fullName}</p>
                  <p className="text-[11px] text-slate-500 capitalize">
                    {getRoleDisplayName(user?.role)}
                    {user?.hospitalName ? ` • ${user.hospitalName}` : ''}
                  </p>
                </div>
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-teal-600 to-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                  {initials}
                </div>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="hidden sm:inline-flex text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                title="Sign out"
              >
                <LogOut className="h-4 w-4 mr-1.5" />
                <span className="text-xs font-medium">Sign out</span>
              </Button>

              {/* Mobile menu button */}
              <Button
                variant="ghost"
                size="sm"
                className="md:hidden"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    item.active
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between px-3 py-1.5">
              <div>
                <p className="text-sm font-semibold text-slate-800">{fullName}</p>
                <p className="text-xs text-slate-500">
                  {getRoleDisplayName(user?.role)}
                  {user?.hospitalName ? ` • ${user.hospitalName}` : ''}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4 mr-1.5" />
                Sign out
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
};

export default Layout;
