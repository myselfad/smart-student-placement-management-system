import { useQuery } from '@tanstack/react-query';
import { Check, FileText, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import ErrorState from '../../components/ErrorState';
import Loader from '../../components/Loader';
import { Badge } from '../../components/ui/Badge';
import { Button, cn } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { APPLICATION_STATUSES, formatDate, statusLabel, statusVariant } from '../../lib/status';

const STAGES = APPLICATION_STATUSES.filter((s) => s.value !== 'REJECTED');

interface HistoryEntry {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  changedAt: string;
  note: string | null;
}

function Progress({ status, history }: { status: string; history: HistoryEntry[] }) {
  const rejected = status === 'REJECTED';
  // A rejected application stops at the last stage it actually reached
  const reached = rejected
    ? Math.max(0, ...history.flatMap((h) => [h.fromStatus, h.toStatus]).map((s) => STAGES.findIndex((x) => x.value === s)))
    : STAGES.findIndex((s) => s.value === status);

  return (
    <ol className="mt-6 grid grid-cols-6 gap-1.5">
      {STAGES.map((stage, i) => {
        const done = i <= reached;
        const stopped = rejected && i === reached;
        return (
          <li key={stage.value} aria-current={i === reached ? 'step' : undefined}>
            <div className={cn('h-1.5 rounded-full', stopped ? 'bg-destructive' : done ? 'bg-primary' : 'bg-muted')} />
            <div className={cn('mt-2 hidden items-center gap-1 text-xs sm:flex', done ? 'font-medium text-foreground' : 'text-muted-foreground')}>
              {stopped ? <X className="h-3 w-3 text-destructive" /> : done && <Check className="h-3 w-3 text-primary" />}
              {stage.label}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default function MyApplications() {
  const { data: applications = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['applications'],
    queryFn: async () => (await apiClient.get('/applications/me')).data as any[],
  });

  if (isLoading) return <Loader text="Loading applications…" />;
  if (isError) return <ErrorState onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <PageHeader title="My applications" description="See which stage each application has reached." />
      {applications.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-8 w-8" />}
          title="No applications yet"
          description="Apply to a drive and follow its progress here."
          action={<Link to="/student/opportunities"><Button>Browse opportunities</Button></Link>}
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const history = app.statusHistory as HistoryEntry[];
            return (
              <Card key={app.id}>
                <CardContent className="p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <Link to={`/student/opportunities/${app.driveId}`} className="text-lg font-semibold hover:text-primary">{app.drive.title}</Link>
                      <p className="text-sm text-muted-foreground">{app.drive.company?.name} · Applied {formatDate(app.appliedAt)}</p>
                    </div>
                    <Badge variant={statusVariant(app.status)}>{statusLabel(app.status)}</Badge>
                  </div>
                  <Progress status={app.status} history={history} />
                  {history.length > 0 && (
                    <details className="mt-5 text-sm">
                      <summary className="cursor-pointer font-medium text-primary">View history</summary>
                      <ul className="mt-3 space-y-3 border-l-2 border-border pl-4">
                        {[...history].reverse().map((h) => (
                          <li key={h.id}>
                            <span className="font-medium">{statusLabel(h.toStatus)}</span>
                            <span className="text-muted-foreground"> · {formatDate(h.changedAt)}</span>
                            {h.note && h.note !== 'Applied' && <p className="text-muted-foreground">{h.note}</p>}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
