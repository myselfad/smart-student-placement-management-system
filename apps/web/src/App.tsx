import { lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './store/useAuthStore';
import { Toaster } from 'react-hot-toast';

// Layouts
import AuthLayout from './layouts/AuthLayout';
import StudentLayout from './layouts/StudentLayout';
import AdminLayout from './layouts/AdminLayout';

// Auth
import Login from './features/auth/Login';
import Register from './features/auth/Register';

// Admin Pages
const AdminDashboard = lazy(() => import('./features/dashboard/AdminDashboard'));
const AdminDrives = lazy(() => import('./features/admin/AdminDrives'));
const AdminDriveApplicants = lazy(() => import('./features/admin/AdminDriveApplicants'));
const AdminStudents = lazy(() => import('./features/admin/AdminStudents'));
const AdminStudentDetail = lazy(() => import('./features/admin/AdminStudentDetail'));
const AdminApplications = lazy(() => import('./features/admin/AdminApplications'));
const AdminAnnouncements = lazy(() => import('./features/admin/AdminAnnouncements'));

// Student Pages
const StudentDashboard = lazy(() => import('./features/dashboard/StudentDashboard'));
const StudentProfile = lazy(() => import('./features/profile/StudentProfile'));
const Opportunities = lazy(() => import('./features/drives/Opportunities'));
const DriveDetail = lazy(() => import('./features/drives/DriveDetail'));
const MyApplications = lazy(() => import('./features/applications/MyApplications'));
const NotificationsList = lazy(() => import('./features/notifications/NotificationsList'));

const Settings = lazy(() => import('./features/settings/Settings'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles: string[] }) {
  const user = useAuthStore((state) => state.user);
  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function App() {
  const user = useAuthStore((state) => state.user);

  return (
    <QueryClientProvider client={queryClient}>
      <Toaster
        position="top-right"
        containerStyle={{ top: 68 }}
        toastOptions={{
          style: {
            background: 'hsl(var(--popover))',
            border: '1px solid hsl(var(--border))',
            borderRadius: '10px',
            color: 'hsl(var(--popover-foreground))',
            fontSize: '14px',
          },
        }}
      />
      <BrowserRouter>
        <Routes>
          {/* Auth */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>

          {/* Student Routes */}
          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <StudentLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<StudentDashboard />} />
            <Route path="profile" element={<StudentProfile />} />
            <Route path="opportunities" element={<Opportunities />} />
            <Route path="opportunities/:id" element={<DriveDetail />} />
            <Route path="applications" element={<MyApplications />} />
            <Route path="notifications" element={<NotificationsList />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Admin Routes — EDITOR role also gets access */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'SUPER_ADMIN', 'EDITOR']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={user?.role === 'EDITOR' ? <Navigate to="/admin/drives" replace /> : <AdminDashboard />} />
            <Route path="drives" element={<AdminDrives />} />
            <Route path="drives/:id/applicants" element={<AdminDriveApplicants />} />
            <Route path="students" element={<AdminStudents />} />
            <Route path="students/:id" element={<AdminStudentDetail />} />
            <Route path="applications" element={<AdminApplications />} />
            <Route path="announcements" element={<AdminAnnouncements />} />
            <Route path="notifications" element={<NotificationsList />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Default */}
          <Route
            path="*"
            element={
              <Navigate
                to={
                  user?.role === 'STUDENT' ? '/student' :
                  user ? '/admin' :
                  '/login'
                }
                replace
              />
            }
          />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
