import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Briefcase, CheckCircle2, IndianRupee, MapPin, Search } from 'lucide-react';
import { apiClient } from '../../api/client';
import ErrorState from '../../components/ErrorState';
import Loader from '../../components/Loader';
import { Badge } from '../../components/ui/Badge';
import { cn } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { PageHeader } from '../../components/ui/PageHeader';
import { deadlineInfo } from '../../lib/status';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'eligible', label: 'Eligible for me' },
  { value: 'applied', label: 'Applied' },
] as const;

export default function Opportunities() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['value']>('all');
  const [jobType, setJobType] = useState('');

  const { data: drives = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['drives', 'OPEN'],
    queryFn: async () => (await apiClient.get('/drives?status=OPEN')).data as any[],
  });

  if (isLoading) return <Loader text="Loading opportunities…" />;
  if (isError) return <ErrorState onRetry={refetch} />;

  const jobTypes = [...new Set(drives.map((d) => d.jobType as string))].sort();
  const query = search.trim().toLowerCase();
  const visible = drives
    .filter((d) => {
      const closed = deadlineInfo(d.applicationDeadline).closed;
      if (filter === 'eligible' && (!d.isEligible || d.hasApplied || closed)) return false;
      if (filter === 'applied' && !d.hasApplied) return false;
      if (jobType && d.jobType !== jobType) return false;
      return !query || [d.title, d.company?.name, d.location].some((v) => v?.toLowerCase().includes(query));
    })
    // Closed drives go last; the API already sorts by deadline
    .sort((a, b) => Number(deadlineInfo(a.applicationDeadline).closed) - Number(deadlineInfo(b.applicationDeadline).closed));

  return (
    <div className="space-y-6">
      <PageHeader title="Placement opportunities" description="Find drives that match your profile, and apply before they close." />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search opportunities" placeholder="Search by role, company or location" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                'h-9 rounded-lg border px-3 text-sm font-medium transition-colors',
                filter === f.value ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:text-foreground'
              )}
            >
              {f.label}
            </button>
          ))}
          <select aria-label="Job type" value={jobType} onChange={(e) => setJobType(e.target.value)} className="h-9 rounded-lg border border-border bg-card px-3 text-sm">
            <option value="">All job types</option>
            {jobTypes.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-8 w-8" />}
          title={drives.length ? 'No matching drives' : 'No open drives'}
          description={drives.length ? 'Try a different search or filter.' : 'New drives will appear here as soon as they open.'}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((drive) => {
            const deadline = deadlineInfo(drive.applicationDeadline);
            return (
              <Link key={drive.id} to={`/student/opportunities/${drive.id}`} className="group rounded-xl">
                <Card className={cn('flex h-full flex-col transition-all group-hover:border-primary/50 group-hover:shadow-md', deadline.closed && 'opacity-70')}>
                  <CardContent className="flex flex-1 flex-col p-5">
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10 text-lg font-bold text-primary">
                        {drive.company?.name?.[0]}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-semibold group-hover:text-primary">{drive.title}</h2>
                        <p className="text-sm text-muted-foreground">{drive.company?.name}</p>
                      </div>
                    </div>
                    <ul className="my-5 flex-1 space-y-2 text-sm text-muted-foreground">
                      <li className="flex items-center gap-2"><IndianRupee className="h-4 w-4" /> {drive.compensation}</li>
                      <li className="flex items-center gap-2"><MapPin className="h-4 w-4" /> {drive.location}</li>
                      <li className="flex items-center gap-2"><Briefcase className="h-4 w-4" /> {drive.jobType}</li>
                    </ul>
                    <div className="flex items-center justify-between border-t border-border pt-4">
                      <span className={cn('text-sm font-medium', deadline.urgent ? 'text-destructive' : 'text-muted-foreground')}>{deadline.label}</span>
                      {drive.hasApplied ? (
                        <Badge><CheckCircle2 className="mr-1 h-3 w-3" /> Applied</Badge>
                      ) : drive.isEligible === undefined ? null : (
                        <Badge variant={drive.isEligible ? 'success' : 'secondary'}>{drive.isEligible ? 'Eligible' : 'Not eligible'}</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
