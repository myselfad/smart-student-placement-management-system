import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Users, Building, Search } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import Loader from '../../components/Loader';
import ErrorState from '../../components/ErrorState';
import { DRIVE_STATUSES, deadlineInfo, errorMessage, formatDate } from '../../lib/status';
import CreateDriveModal from './CreateDriveModal';

export default function AdminDrives() {
  const [search, setSearch] = useState('');

  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();

  const { data: drives, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-drives'],
    queryFn: async () => {
      const res = await apiClient.get('/drives');
      return res.data;
    }
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => apiClient.patch(`/drives/${id}/status`, { status }),
    onSuccess: (_res, { status }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-drives'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      toast.success(status === 'OPEN' ? 'Drive opened. Students have been notified.' : 'Drive status updated');
    },
    onError: (err) => toast.error(errorMessage(err, 'The status could not be updated')),
  });

  const filtered = (drives || []).filter((d: any) => {
    const q = search.toLowerCase();
    return !q || d.title?.toLowerCase().includes(q) || d.company?.name?.toLowerCase().includes(q);
  });

  if (isLoading) return <Loader text="Loading drives…" />;
  if (isError) return <ErrorState onRetry={refetch} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Placement Drives"
        description="Manage and track campus recruitment opportunities."
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
          <Input
            placeholder="Search drives..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 w-52"
          />
        </div>
        <Button className="gap-2" onClick={() => setParams({ create: '1' })}>
          <Plus className="w-4 h-4" /> Create drive
        </Button>
      </PageHeader>

      {filtered.length === 0 ? (
        search ? (
          <EmptyState
            icon={<Search className="h-10 w-10" />}
            title="No results found"
            description={`No drives match "${search}".`}
          />
        ) : (
          <EmptyState
            icon={<Building className="h-10 w-10" />}
            title="No placement drives yet"
            description="Create your first placement drive to start the recruitment process."
          />
        )
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Company & Role</TableHead>
              <TableHead>Package</TableHead>
              <TableHead>Deadline</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Applicants</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((drive: any) => (
              <TableRow key={drive.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/15 to-[hsl(196,100%,47%)]/15 flex items-center justify-center flex-shrink-0">
                      <Building className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <div className="font-semibold text-foreground text-sm">{drive.title}</div>
                      <div className="text-xs text-muted-foreground">{drive.company?.name}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{drive.compensation || '—'}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatDate(drive.applicationDeadline)}
                  {drive.status === 'OPEN' && deadlineInfo(drive.applicationDeadline).closed && (
                    <div className="text-xs font-medium text-destructive">Deadline passed</div>
                  )}
                </TableCell>
                <TableCell>
                  <select
                    aria-label={`Status of ${drive.title}`}
                    value={drive.status}
                    disabled={updateStatus.isPending}
                    onChange={(e) => updateStatus.mutate({ id: drive.id, status: e.target.value })}
                    className="h-8 rounded-lg border border-input bg-card px-2 text-sm font-medium"
                  >
                    {DRIVE_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
                  </select>
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex items-center justify-center gap-1.5 text-sm font-medium">
                    <Users className="w-3.5 h-3.5 text-muted-foreground" />
                    {drive._count?.applications ?? 0}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Link to={`/admin/drives/${drive.id}/applicants`}>
                    <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80 hover:bg-primary/5">
                      Manage →
                    </Button>
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {params.has('create') && <CreateDriveModal onClose={() => setParams({}, { replace: true })} />}
    </div>
  );
}
