import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { useState } from 'react';
import { Download, FileText, Search } from 'lucide-react';
import ErrorState from '../../components/ErrorState';
import { downloadCsv } from '../../lib/csv';
import { formatDate, statusLabel, statusVariant } from '../../lib/status';
import { PageHeader } from '../../components/ui/PageHeader';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { Button, cn } from '../../components/ui/Button';
import Loader from '../../components/Loader';

const STATUS_TABS: { label: string; matches: string[] }[] = [
  { label: 'All', matches: [] },
  { label: 'Applied', matches: ['APPLIED'] },
  { label: 'Shortlisted', matches: ['SHORTLISTED'] },
  { label: 'Assessment', matches: ['ASSESSMENT'] },
  { label: 'Interview', matches: ['TECHNICAL_INTERVIEW', 'HR_INTERVIEW'] },
  { label: 'Selected', matches: ['SELECTED'] },
  { label: 'Rejected', matches: ['REJECTED'] },
];

export default function AdminApplications() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(STATUS_TABS[0]);

  const { data: applications, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-applications'],
    queryFn: async () => {
      const res = await apiClient.get('/applications/admin');
      return res.data;
    }
  });

  const filtered = (applications || []).filter((app: any) => {
    const matchesSearch = !search ||
      app.studentProfile?.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      app.drive?.title?.toLowerCase().includes(search.toLowerCase()) ||
      app.drive?.company?.name?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter.matches.length === 0 || statusFilter.matches.includes(app.status);
    return matchesSearch && matchesStatus;
  });

  if (isLoading) return <Loader text="Loading applications…" />;
  if (isError) return <ErrorState onRetry={refetch} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Applications"
        description="Track student applications across all placement drives."
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
          <Input
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 w-52"
          />
        </div>
        <Button
          variant="outline"
          className="gap-2"
          disabled={filtered.length === 0}
          onClick={() => downloadCsv('applications', filtered as any[], [
            ['Student', (a) => a.studentProfile?.fullName],
            ['Email', (a) => a.studentProfile?.user?.email],
            ['Company', (a) => a.drive?.company?.name],
            ['Role', (a) => a.drive?.title],
            ['Status', (a) => statusLabel(a.status)],
            ['Applied on', (a) => formatDate(a.appliedAt)],
          ])}
        >
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </PageHeader>

      {/* Status Tabs */}
      <div className="flex gap-1 p-1 bg-card border border-border rounded-xl w-fit max-w-full flex-wrap">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.label}
            type="button"
            aria-pressed={statusFilter === tab}
            onClick={() => setStatusFilter(tab)}
            className={cn(
              'px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200',
              statusFilter === tab
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/30'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-10 w-10" />}
          title="No applications found"
          description={search || statusFilter.matches.length ? 'Try adjusting your filters.' : 'No applications have been submitted yet.'}
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Drive / Company</TableHead>
              <TableHead>Applied</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((app: any) => {
              const initials = app.studentProfile?.fullName
                ? app.studentProfile.fullName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
                : 'ST';
              return (
                <TableRow key={app.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/20 to-[hsl(196,100%,47%)]/20 flex items-center justify-center text-primary text-xs font-semibold flex-shrink-0">
                        {initials}
                      </div>
                      <div className="font-semibold text-sm text-foreground">
                        {app.studentProfile?.fullName || 'Student'}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-sm text-foreground">{app.drive?.title}</div>
                    <div className="text-xs text-muted-foreground">{app.drive?.company?.name}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {app.appliedAt ? formatDate(app.appliedAt) : '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(app.status)}>
                      {statusLabel(app.status)}
                    </Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
