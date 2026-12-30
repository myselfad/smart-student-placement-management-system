import { useQuery } from '@tanstack/react-query';
import { Award, Briefcase, Building, Plus, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiClient } from '../../api/client';
import ErrorState from '../../components/ErrorState';
import Loader from '../../components/Loader';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatCard } from '../../components/ui/StatCard';
import { useAuthStore } from '../../store/useAuthStore';

interface Row { name: string; count: number }

const sentenceCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

function BarCard({ title, description, rows, unit }: { title: string; description: string; rows: Row[]; unit: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.every((r) => r.count === 0) ? (
          <EmptyState title="Nothing to show yet" className="border-none py-10" />
        ) : (
          <ResponsiveContainer width="100%" height={rows.length * 38 + 10}>
            <BarChart layout="vertical" data={rows} margin={{ top: 0, right: 36, left: 0, bottom: 0 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" width={150} axisLine={false} tickLine={false} tick={{ fontSize: 13, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip
                cursor={{ fill: 'hsl(var(--muted))' }}
                formatter={(value) => [value, unit]}
                contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))' }}
                labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600 }}
                itemStyle={{ color: 'hsl(var(--foreground))' }}
              />
              <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false}>
                <LabelList dataKey="count" position="right" fill="hsl(var(--foreground))" fontSize={13} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => (await apiClient.get('/dashboard/admin')).data,
  });

  if (isLoading) return <Loader text="Loading dashboard…" />;
  if (isError) return <ErrorState onRetry={refetch} />;

  const { metrics } = data;
  const placed = metrics.placedStudents ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome, {user?.name || 'Admin'}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Placement activity across the campus.</p>
        </div>
        <Link to="/admin/drives?create=1"><Button className="gap-2"><Plus className="h-4 w-4" /> Create drive</Button></Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Students" value={metrics.totalStudents} icon={<Users className="h-5 w-5" />} accent="blue" />
        <StatCard title="Open drives" value={metrics.totalDrives} icon={<Building className="h-5 w-5" />} accent="cyan" />
        <StatCard title="Applications" value={metrics.totalApplications} icon={<Briefcase className="h-5 w-5" />} accent="violet" />
        <StatCard title="Offers made" value={metrics.totalOffers} icon={<Award className="h-5 w-5" />} accent="emerald" />
      </div>

      <Card>
        <CardContent className="p-5">
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-semibold">Placement rate</p>
            <p className="text-2xl font-bold tabular-nums">{metrics.placementPercentage}%</p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${metrics.placementPercentage}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{placed} of {metrics.totalStudents} students have at least one offer.</p>
        </CardContent>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <BarCard title="Application pipeline" description="Applications at each stage" unit="Applications" rows={data.applicationsByStatus.map((r: Row) => ({ ...r, name: sentenceCase(r.name).replace(/^Hr/, 'HR') }))} />
        <div className="space-y-6">
          <BarCard title="Most applied companies" description="Top five by applications" unit="Applications" rows={data.applicationsByCompany} />
          <BarCard title="Placed students by branch" description="Each student counted once" unit="Students" rows={data.placedByBranch ?? []} />
        </div>
      </div>
    </div>
  );
}
