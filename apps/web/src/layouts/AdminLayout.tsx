import { Building, FileText, LayoutDashboard, Megaphone, Settings, Users } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import AppShell, { type NavItem } from './AppShell';

const navItems: NavItem[] = [
  { name: 'Overview', href: '/admin', icon: LayoutDashboard, exact: true },
  { name: 'Placement Drives', href: '/admin/drives', icon: Building },
  { name: 'Students', href: '/admin/students', icon: Users },
  { name: 'Applications', href: '/admin/applications', icon: FileText },
  { name: 'Announcements', href: '/admin/announcements', icon: Megaphone },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
];

export default function AdminLayout() {
  const role = useAuthStore((s) => s.user?.role);
  // The analytics endpoint is for admins; editors start on the drives page
  const items = role === 'EDITOR' ? navItems.filter((i) => i.href !== '/admin') : navItems;
  return <AppShell portal="Placement Cell" basePath="/admin" navItems={items} />;
}
