import { Suspense, useEffect, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, GraduationCap, LogOut, Menu, Moon, Sun, X, type LucideIcon } from 'lucide-react';
import { apiClient } from '../api/client';
import { cn } from '../components/ui/Button';
import Loader from '../components/Loader';
import { initialsOf } from '../lib/status';
import { useAuthStore } from '../store/useAuthStore';
import { useThemeStore } from '../store/useThemeStore';

export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
}

interface AppShellProps {
  portal: string;
  basePath: string;
  navItems: NavItem[];
}

const iconButton = 'relative rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground';

function useUnreadCount() {
  const { data } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: async () => (await apiClient.get('/notifications/unread-count')).data.count as number,
    refetchInterval: 60_000,
  });
  return data ?? 0;
}

function Sidebar({ portal, navItems, unread }: Omit<AppShellProps, 'basePath'> & { unread: number }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, logout } = useAuthStore();
  const name = user?.name || user?.email.split('@')[0] || 'Account';

  const signOut = () => {
    queryClient.clear(); // the next person on this computer must not see cached data
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0a66c2]">
          <GraduationCap className="h-5 w-5 text-white" />
        </div>
        <div>
          <div className="text-sm font-bold leading-none text-white">SSPMS</div>
          <div className="mt-1 text-xs text-slate-400">{portal}</div>
        </div>
      </div>

      <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              to={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                active ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              )}
            >
              <item.icon className="h-4 w-4 flex-shrink-0" />
              <span className="flex-1">{item.name}</span>
              {item.name === 'Notifications' && unread > 0 && (
                <span className="rounded-full bg-[#0a66c2] px-2 py-0.5 text-xs font-semibold text-white">{unread}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-3 border-t border-white/10 p-4">
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#0a66c2] text-xs font-bold text-white">
          {initialsOf(name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-slate-200">{name}</div>
          <div className="text-xs capitalize text-slate-400">{user?.role.replace(/_/g, ' ').toLowerCase()}</div>
        </div>
        <button type="button" onClick={signOut} aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default function AppShell({ portal, basePath, navItems }: AppShellProps) {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, setTheme } = useThemeStore();
  const unread = useUnreadCount();

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  const current = [...navItems].reverse().find((i) => (i.exact ? pathname === i.href : pathname.startsWith(i.href)));
  const page = current?.name ?? 'Notifications';
  const sidebar = <Sidebar portal={portal} navItems={navItems} unread={unread} />;
  const sidebarClass = 'w-60 bg-[#131b24] border-r border-white/5';

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className={cn('fixed inset-y-0 z-30 hidden lg:block', sidebarClass)}>{sidebar}</aside>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -240 }}
              animate={{ x: 0 }}
              exit={{ x: -240 }}
              transition={{ duration: 0.2 }}
              className={cn('fixed inset-y-0 left-0 z-50 lg:hidden', sidebarClass)}
            >
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="absolute right-3 top-5 rounded-lg p-2 text-slate-400 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-h-screen flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-card px-4 lg:px-8">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open menu" className={cn(iconButton, 'lg:hidden')}>
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold">{page}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
              className={iconButton}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to={`${basePath}/notifications`} aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} className={iconButton}>
              <Bell className="h-4 w-4" />
              {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive ring-2 ring-card" />}
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-8">
          <Suspense fallback={<Loader />}>
            <div key={pathname} className="animate-fade-in">
              <Outlet />
            </div>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
