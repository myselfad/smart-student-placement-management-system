import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import Loader from '../../components/Loader';
import ErrorState from '../../components/ErrorState';
import { Button } from '../../components/ui/Button';
import { ArrowLeft, Download, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { downloadCsv } from '../../lib/csv';
import { APPLICATION_STATUSES, errorMessage, formatDate, statusLabel, statusVariant } from '../../lib/status';
import { useAuthStore } from '../../store/useAuthStore';

export default function AdminDriveApplicants() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const canDecide = useAuthStore((s) => s.user?.role) !== 'EDITOR';

  const { data: applications, isLoading, isError, refetch } = useQuery({
    queryKey: ['drive-applications', id],
    queryFn: async () => {
      const res = await apiClient.get(`/drives/${id}/applications`);
      return res.data;
    }
  });

  const updateStatus = useMutation({
    mutationFn: async ({ appId, status }: { appId: string; status: string }) => {
      await apiClient.patch(`/applications/${appId}/status`, { status });
    },
    onSuccess: () => {
      for (const key of ['drive-applications', 'admin-applications', 'admin-students', 'admin-dashboard']) queryClient.invalidateQueries({ queryKey: [key] });
      toast.success('Stage updated. The student has been notified.');
    },
    onError: (err) => toast.error(errorMessage(err, 'The stage could not be updated')),
  });

  if (isLoading) return <Loader text="Loading applicants…" />;
  if (isError) return <ErrorState onRetry={refetch} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <Link
        to="/admin/drives"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Drives
      </Link>

      <PageHeader
        title="Manage Applicants"
        description="Review and update student application stages for this drive."
      >
        {applications?.length > 0 && (
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => downloadCsv('applicants', applications as any[], [
              ['Name', (a) => a.studentProfile?.fullName],
              ['Email', (a) => a.studentProfile?.user?.email],
              ['Phone', (a) => a.studentProfile?.phone],
              ['Branch', (a) => a.studentProfile?.branch],
              ['CGPA', (a) => a.studentProfile?.cgpa],
              ['Skills', (a) => a.studentProfile?.studentSkills?.map((s: any) => s.skill.name).join(', ')],
              ['Stage', (a) => statusLabel(a.status)],
              ['Applied on', (a) => formatDate(a.appliedAt)],
              ['Resume', (a) => a.resume?.fileUrl],
            ])}
          >
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        )}
      </PageHeader>

      {!applications || applications.length === 0 ? (
        <EmptyState
          icon={<Users className="h-10 w-10" />}
          title="No applicants yet"
          description="No students have applied to this placement drive yet."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Branch & CGPA</TableHead>
              <TableHead>Applied</TableHead>
              <TableHead>Current Stage</TableHead>
              <TableHead className="text-right">Update Stage</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {applications.map((app: any) => {
              const initials = app.studentProfile?.fullName
                ? app.studentProfile.fullName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
                : 'ST';
              return (
                <TableRow key={app.id} className="hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => navigate(`/admin/students/${app.studentProfileId}`)}>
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
                  <TableCell className="text-sm text-muted-foreground">
                    {app.studentProfile?.branch || '—'}
                    {app.studentProfile?.cgpa && (
                      <span className="ml-1 font-medium text-foreground">· {app.studentProfile.cgpa}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(app.appliedAt)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(app.status)}>
                      {statusLabel(app.status)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <select
                      className="h-9 w-44 rounded-lg border border-input bg-card px-3 py-1 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/60"
                      aria-label={`Stage for ${app.studentProfile?.fullName}`}
                      value={app.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => updateStatus.mutate({ appId: app.id, status: e.target.value })}
                      disabled={!canDecide || updateStatus.isPending}
                    >
                      {APPLICATION_STATUSES.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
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
