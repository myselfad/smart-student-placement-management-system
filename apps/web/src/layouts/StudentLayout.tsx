import { Bell, Briefcase, FileText, LayoutDashboard, Settings, User } from 'lucide-react';
import AppShell, { type NavItem } from './AppShell';

const navItems: NavItem[] = [
  { name: 'Dashboard', href: '/student', icon: LayoutDashboard, exact: true },
  { name: 'Opportunities', href: '/student/opportunities', icon: Briefcase },
  { name: 'My Applications', href: '/student/applications', icon: FileText },
  { name: 'Notifications', href: '/student/notifications', icon: Bell },
  { name: 'My Profile', href: '/student/profile', icon: User },
  { name: 'Settings', href: '/student/settings', icon: Settings },
];

export default function StudentLayout() {
  return <AppShell portal="Student Portal" basePath="/student" navItems={navItems} />;
}
