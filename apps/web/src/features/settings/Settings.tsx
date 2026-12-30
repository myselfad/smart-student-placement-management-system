import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Moon, Sun } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/client';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { controlClass, Field } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { errorMessage } from '../../lib/status';
import { useAuthStore } from '../../store/useAuthStore';
import { useThemeStore } from '../../store/useThemeStore';

function ChangePassword() {
  const change = useMutation({
    mutationFn: ({ body }: { body: object; form: HTMLFormElement }) => apiClient.post('/auth/change-password', body),
    onSuccess: (_res, { form }) => {
      form.reset();
      toast.success('Password changed');
    },
    onError: (err) => toast.error(errorMessage(err, 'The password could not be changed')),
  });

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (data.newPassword !== data.confirm) {
      toast.error('The new passwords do not match');
      return;
    }
    change.mutate({ form, body: { currentPassword: data.currentPassword, newPassword: data.newPassword } });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Change password</CardTitle>
        <CardDescription>Use at least 8 characters.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Current password"><input name="currentPassword" type="password" autoComplete="current-password" required className={controlClass} /></Field>
          <Field label="New password"><input name="newPassword" type="password" autoComplete="new-password" minLength={8} required className={controlClass} /></Field>
          <Field label="Confirm new password"><input name="confirm" type="password" autoComplete="new-password" minLength={8} required className={controlClass} /></Field>
          <Button type="submit" disabled={change.isPending}>{change.isPending ? 'Saving…' : 'Change password'}</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function InviteStaff() {
  const [invited, setInvited] = useState<{ email: string; password: string } | null>(null);
  const invite = useMutation({
    mutationFn: async (body: object) => (await apiClient.post('/auth/admin/invite', body)).data,
    onSuccess: (data) => setInvited({ email: data.user.email, password: data.tempPassword }),
    onError: (err) => toast.error(errorMessage(err, 'The account could not be created')),
  });

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setInvited(null);
    invite.mutate(Object.fromEntries(new FormData(e.currentTarget)));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add a staff member</CardTitle>
        <CardDescription>Editors manage drives and announcements. Admins can also decide applications.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Email"><input name="email" type="email" required className={controlClass} /></Field>
          <Field label="Role">
            <select name="role" className={controlClass}>
              <option value="EDITOR">Editor</option>
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super admin</option>
            </select>
          </Field>
          <Button type="submit" disabled={invite.isPending}>{invite.isPending ? 'Creating…' : 'Create account'}</Button>
        </form>
        {invited && (
          <div role="status" className="mt-4 rounded-lg border border-border bg-muted p-4 text-sm">
            <p>Share this temporary password with {invited.email}. It is shown only once.</p>
            <code className="mt-2 block select-all font-mono text-base font-semibold">{invited.password}</code>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Settings() {
  const { theme, setTheme } = useThemeStore();
  const user = useAuthStore((s) => s.user);

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description={`Signed in as ${user?.email}`} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Saved on this device.</CardDescription>
          </CardHeader>
          <CardContent className="flex gap-2">
            <Button variant={theme === 'light' ? 'default' : 'outline'} aria-pressed={theme === 'light'} onClick={() => setTheme('light')} className="gap-2"><Sun className="h-4 w-4" /> Light</Button>
            <Button variant={theme === 'dark' ? 'default' : 'outline'} aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')} className="gap-2"><Moon className="h-4 w-4" /> Dark</Button>
          </CardContent>
        </Card>
        <ChangePassword />
        {user?.role === 'SUPER_ADMIN' && <InviteStaff />}
      </div>
    </div>
  );
}
