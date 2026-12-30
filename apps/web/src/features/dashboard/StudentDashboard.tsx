import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Award, Briefcase, CalendarDays, CheckCircle2, UserCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import ErrorState from '../../components/ErrorState';
import Loader from '../../components/Loader';
import { Badge } from '../../components/ui/Badge';
import { Button, cn } from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatCard } from '../../components/ui/StatCard';
import { deadlineInfo } from '../../lib/status';
import { useAuthStore } from '../../store/useAuthStore';

export default function StudentDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['student-dashboard'],
    queryFn: async () => (await apiClient.get('/dashboard/student')).data,
  });

  if (isLoading) return <Loader text="Loading dashboard…" />;
  if (isError) return <ErrorState onRetry={refetch} />;

  const completion = data.profileCompletionPct ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome, {user?.name?.split(' ')[0] || 'student'}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Here is where your placement journey stands.</p>
        </div>
        <Link to="/student/opportunities"><Button className="gap-2"><Briefcase className="h-4 w-4" /> Browse opportunities</Button></Link>
      </div>

      {completion < 100 && (
        <Card>
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex-1">
              <div className="flex justify-between text-sm font-medium">
                <span>Your profile is {completion}% complete</span>
              </div>
              <div role="progressbar" aria-label="Profile completion" aria-valuenow={completion} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${completion}%` }} />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">Missing details can make you ineligible for drives.</p>
            </div>
            <Link to="/student/profile"><Button variant="outline">Complete profile</Button></Link>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Drives you can apply to" value={data.eligibleDrives ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} accent="cyan" />
        <StatCard title="Applications in progress" value={data.activeApplications ?? 0} icon={<Briefcase className="h-5 w-5" />} accent="blue" />
        <StatCard title="Offers" value={data.offers ?? 0} icon={<Award className="h-5 w-5" />} accent="emerald" />
        <StatCard title="Profile complete" value={`${completion}%`} icon={<UserCircle className="h-5 w-5" />} accent="violet" />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between border-b border-border pb-4">
          <CardTitle>Closing soon</CardTitle>
          <Link to="/student/opportunities" className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">View all <ArrowRight className="h-4 w-4" /></Link>
        </CardHeader>
        {data.upcomingDeadlines.length === 0 ? (
          <EmptyState icon={<CalendarDays className="h-8 w-8" />} title="No upcoming deadlines" description="New drives will show up here." className="border-none" />
        ) : (
          <ul className="divide-y divide-border">
            {data.upcomingDeadlines.map((drive: any) => {
              const deadline = deadlineInfo(drive.applicationDeadline);
              return (
                <li key={drive.id}>
                  <Link to={`/student/opportunities/${drive.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-muted/50">
                    <div>
                      <p className="font-medium">{drive.title}</p>
                      <p className="text-sm text-muted-foreground">{drive.company?.name} · {drive.compensation}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      {drive.hasApplied ? <Badge>Applied</Badge> : drive.isEligible && <Badge variant="success">Eligible</Badge>}
                      <span className={cn('text-sm font-medium', deadline.urgent ? 'text-destructive' : 'text-muted-foreground')}>{deadline.label}</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
