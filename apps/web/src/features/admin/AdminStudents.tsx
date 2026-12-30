import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { useState } from 'react';
import { Download, Users, Search, GraduationCap, CheckCircle2, Clock } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import Loader from '../../components/Loader';
import ErrorState from '../../components/ErrorState';
import { Button } from '../../components/ui/Button';
import { downloadCsv } from '../../lib/csv';
import { BRANCHES } from '../../lib/status';
import { useNavigate } from 'react-router-dom';

export default function AdminStudents() {
  const [search, setSearch] = useState('');
  const [branch, setBranch] = useState('');
  const [placement, setPlacement] = useState('');
  const navigate = useNavigate();

  const { data: students, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-students'],
    queryFn: async () => {
      const res = await apiClient.get('/students');
      return res.data;
    }
  });

  const filtered = (students || []).filter((s: any) => {
    const q = search.toLowerCase();
    if (branch && s.branch !== branch) return false;
    if (placement && s.isPlaced !== (placement === 'placed')) return false;
    return (
      !q ||
      s.fullName?.toLowerCase().includes(q) ||
      s.branch?.toLowerCase().includes(q) ||
      s.email?.toLowerCase().includes(q)
    );
  });

  if (isLoading) return <Loader text="Loading students…" />;
  if (isError) return <ErrorState onRetry={refetch} />;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-fade-in">
      <PageHeader
        title="Students"
        description="Manage student profiles and placement progress."
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
          <Input
            placeholder="Search by name, email or branch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 w-64 shadow-sm"
          />
        </div>
        <Button
          variant="outline"
          className="gap-2"
          disabled={filtered.length === 0}
          onClick={() => downloadCsv('students', filtered as any[], [
            ['Name', (s) => s.fullName],
            ['Email', (s) => s.email],
            ['Phone', (s) => s.phone],
            ['Branch', (s) => s.branch],
            ['Graduation year', (s) => s.graduationYear],
            ['CGPA', (s) => s.cgpa],
            ['Backlogs', (s) => s.backlogCount],
            ['Skills', (s) => s.skills?.join(', ')],
            ['Applications', (s) => s.applicationCount],
            ['Placed', (s) => (s.isPlaced ? 'Yes' : 'No')],
          ])}
        >
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Branch" value={branch} onChange={(e) => setBranch(e.target.value)} className="h-9 rounded-lg border border-border bg-card px-3 text-sm">
          <option value="">All branches</option>
          {BRANCHES.map((b) => <option key={b}>{b}</option>)}
        </select>
        <select aria-label="Placement status" value={placement} onChange={(e) => setPlacement(e.target.value)} className="h-9 rounded-lg border border-border bg-card px-3 text-sm">
          <option value="">Placed and seeking</option>
          <option value="placed">Placed</option>
          <option value="seeking">Seeking</option>
        </select>
        <span className="text-sm text-muted-foreground">{filtered.length} of {students?.length ?? 0} students</span>
      </div>

      {filtered.length === 0 ? (
        students?.length ? (
          <EmptyState
            icon={<Search className="h-10 w-10" />}
            title="No results found"
            description="Try a different search or filter."
          />
        ) : (
          <EmptyState
            icon={<Users className="h-10 w-10" />}
            title="No students yet"
            description="Once students register and complete their profiles, they'll appear here."
          />
        )
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="font-semibold text-muted-foreground">Student</TableHead>
                <TableHead className="font-semibold text-muted-foreground">Branch</TableHead>
                <TableHead className="font-semibold text-muted-foreground">CGPA</TableHead>
                <TableHead className="font-semibold text-muted-foreground">Grad Year</TableHead>
                <TableHead className="font-semibold text-muted-foreground">Backlogs</TableHead>
                <TableHead className="font-semibold text-muted-foreground">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((student: any) => {
                const initials = student.fullName
                  ? student.fullName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
                  : (student.email?.slice(0, 2).toUpperCase() || 'ST');

                return (
                  <TableRow 
                    key={student.id} 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => navigate(`/admin/students/${student.id}`)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-sm font-semibold flex-shrink-0">
                          {initials}
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{student.fullName || 'Unnamed'}</div>
                          <div className="text-xs text-muted-foreground font-medium">{student.email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground font-medium text-sm">{student.branch || '—'}</TableCell>
                    <TableCell>
                      {student.cgpa ? (
                        <span className="font-semibold text-sm text-foreground">{student.cgpa}</span>
                      ) : <span className="text-muted-foreground text-sm">—</span>}
                    </TableCell>
                    <TableCell className="text-muted-foreground font-medium text-sm">{student.graduationYear || '—'}</TableCell>
                    <TableCell>
                      {student.backlogCount > 0 ? (
                        <Badge variant="destructive" className="bg-red-50 text-red-700 border-red-200">{student.backlogCount} backlog{student.backlogCount > 1 ? 's' : ''}</Badge>
                      ) : (
                        <Badge variant="success" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                          <CheckCircle2 className="h-3 w-3 mr-1" /> Clean
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {student.isPlaced ? (
                        <Badge variant="success" className="bg-blue-50 text-blue-700 border-blue-200">
                          <GraduationCap className="h-3.5 w-3.5 mr-1" /> Placed
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-muted text-muted-foreground border-border">
                          <Clock className="h-3.5 w-3.5 mr-1" /> Seeking
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
