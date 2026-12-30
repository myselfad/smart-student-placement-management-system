import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Megaphone, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/client';
import ErrorState from '../../components/ErrorState';
import Loader from '../../components/Loader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { controlClass, Field } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { BRANCHES, errorMessage, formatDate } from '../../lib/status';

interface Announcement {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  createdBy: { name: string | null; email: string };
  audience: { branch?: string | null; graduationYear?: number | null };
}

const audienceLabel = ({ branch, graduationYear }: Announcement['audience']) =>
  [branch, graduationYear && `Class of ${graduationYear}`].filter(Boolean).join(' · ') || 'All students';

function ComposeModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const send = useMutation({
    mutationFn: async (form: FormData) => {
      const year = String(form.get('graduationYear') ?? '');
      const res = await apiClient.post('/announcements', {
        title: String(form.get('title')).trim(),
        body: String(form.get('body')).trim(),
        branch: String(form.get('branch') ?? '') || undefined,
        graduationYear: year ? Number(year) : undefined,
      });
      return res.data.recipientCount as number;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
      toast.success(`Sent to ${count} student${count === 1 ? '' : 's'}`);
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err, 'The announcement could not be sent')),
  });

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    send.mutate(new FormData(e.currentTarget));
  };

  return (
    <Modal title="New announcement" description="Students get it in their notifications." onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" className="sm:col-span-2"><input name="title" required className={controlClass} /></Field>
        <Field label="Message" className="sm:col-span-2"><textarea name="body" required rows={4} className={controlClass} /></Field>
        <Field label="Branch">
          <select name="branch" className={controlClass}>
            <option value="">All branches</option>
            {BRANCHES.map((b) => <option key={b}>{b}</option>)}
          </select>
        </Field>
        <Field label="Graduation year"><input name="graduationYear" type="number" min={2000} max={2100} placeholder="All years" className={controlClass} /></Field>
        <div className="flex justify-end sm:col-span-2">
          <Button type="submit" disabled={send.isPending}>{send.isPending ? 'Sending…' : 'Send announcement'}</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminAnnouncements() {
  const [composing, setComposing] = useState(false);
  const { data: announcements = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['announcements'],
    queryFn: async () => (await apiClient.get('/announcements')).data as Announcement[],
  });

  if (isLoading) return <Loader text="Loading announcements…" />;
  if (isError) return <ErrorState onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Announcements" description="Updates sent to students by the placement cell.">
        <Button className="gap-2" onClick={() => setComposing(true)}><Plus className="h-4 w-4" /> New announcement</Button>
      </PageHeader>

      {announcements.length === 0 ? (
        <EmptyState icon={<Megaphone className="h-8 w-8" />} title="No announcements yet" description="Send the first one to reach every student at once." />
      ) : (
        <div className="space-y-3">
          {announcements.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold">{item.title}</h2>
                  <Badge>{audienceLabel(item.audience)}</Badge>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{item.body}</p>
                <p className="mt-3 text-xs text-muted-foreground">{formatDate(item.createdAt)} by {item.createdBy.name || item.createdBy.email}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {composing && <ComposeModal onClose={() => setComposing(false)} />}
    </div>
  );
}
