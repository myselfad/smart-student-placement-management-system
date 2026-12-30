import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/client';
import { Button, cn } from '../../components/ui/Button';
import { controlClass, Field } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { BRANCHES, errorMessage } from '../../lib/status';
import { useAuthStore } from '../../store/useAuthStore';

const NEW_COMPANY = 'new';
const thisYear = new Date().getFullYear();
const YEARS = [thisYear, thisYear + 1, thisYear + 2, thisYear + 3];

function Chips<T extends string | number>({ label, options, value, onChange }: { label: string; options: T[]; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <fieldset className="sm:col-span-2">
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const on = value.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((v) => v !== option) : [...value, option])}
              className={cn(
                'rounded-full border px-3 py-1.5 text-sm transition-colors',
                on ? 'border-primary bg-primary text-primary-foreground' : 'border-input text-muted-foreground hover:border-primary'
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function CreateDriveModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const canAddCompany = useAuthStore((s) => s.user?.role) !== 'EDITOR';
  const [companyId, setCompanyId] = useState('');
  const [branches, setBranches] = useState<string[]>([]);
  const [years, setYears] = useState<number[]>([]);

  const { data: companies = [] } = useQuery({
    queryKey: ['companies'],
    queryFn: async () => (await apiClient.get('/companies')).data as { id: string; name: string }[],
  });

  const create = useMutation({
    mutationFn: async ({ form, status }: { form: FormData; status: 'OPEN' | 'DRAFT' }) => {
      const text = (name: string) => String(form.get(name) ?? '').trim();
      const number = (name: string) => (text(name) === '' ? undefined : Number(text(name)));

      let company = companyId;
      if (company === NEW_COMPANY) {
        const res = await apiClient.post('/companies', { name: text('companyName'), industry: text('industry') || undefined });
        company = res.data.id;
        // Keep it selected, so a retry after an error does not add the company twice
        await queryClient.invalidateQueries({ queryKey: ['companies'] });
        setCompanyId(company);
      }

      await apiClient.post('/drives', {
        companyId: company,
        title: text('title'),
        description: text('description'),
        location: text('location'),
        compensation: text('compensation'),
        jobType: text('jobType'),
        selectionProcess: text('selectionProcess') || undefined,
        openings: number('openings'),
        applicationDeadline: new Date(`${text('deadline')}T23:59:59`).toISOString(),
        minCgpa: number('minCgpa'),
        maxBacklogs: number('maxBacklogs'),
        allowedBranches: branches,
        allowedGraduationYears: years,
        requiredSkills: text('skills').split(',').map((s) => s.trim()).filter(Boolean),
        status,
      });
      return status;
    },
    onSuccess: (status) => {
      queryClient.invalidateQueries({ queryKey: ['admin-drives'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      toast.success(status === 'OPEN' ? 'Drive published. Students have been notified.' : 'Draft saved');
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err, 'The drive could not be created')),
  });

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!branches.length || !years.length) {
      toast.error('Choose at least one branch and one graduation year');
      return;
    }
    const button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    create.mutate({ form: new FormData(e.currentTarget), status: button?.value === 'DRAFT' ? 'DRAFT' : 'OPEN' });
  };

  const tomorrow = new Date(Date.now() + 86_400_000).toLocaleDateString('en-CA');

  return (
    <Modal title="Create placement drive" description="Publishing a drive notifies every active student." onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Company" className={companyId === NEW_COMPANY ? '' : 'sm:col-span-2'}>
          <select required value={companyId} onChange={(e) => setCompanyId(e.target.value)} className={controlClass}>
            <option value="">Select a company</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            {canAddCompany && <option value={NEW_COMPANY}>+ Add a new company</option>}
          </select>
        </Field>
        {companyId === NEW_COMPANY && (
          <Field label="Company name"><input name="companyName" required minLength={2} className={controlClass} /></Field>
        )}
        {companyId === NEW_COMPANY && (
          <Field label="Industry (optional)" className="sm:col-span-2"><input name="industry" className={controlClass} /></Field>
        )}
        <Field label="Role"><input name="title" required placeholder="Software Engineer" className={controlClass} /></Field>
        <Field label="Job type">
          <select name="jobType" className={controlClass}>
            <option>Full-time</option><option>Internship</option><option>Internship + PPO</option>
          </select>
        </Field>
        <Field label="Location"><input name="location" required placeholder="Pune / Hybrid" className={controlClass} /></Field>
        <Field label="Compensation"><input name="compensation" required placeholder="8 LPA" className={controlClass} /></Field>
        <Field label="Openings"><input name="openings" type="number" min={1} required defaultValue={1} className={controlClass} /></Field>
        <Field label="Last date to apply"><input name="deadline" type="date" min={tomorrow} required className={controlClass} /></Field>
        <Field label="Job description" className="sm:col-span-2"><textarea name="description" required rows={3} className={controlClass} /></Field>
        <Field label="Selection process (optional)" className="sm:col-span-2">
          <input name="selectionProcess" placeholder="Online test, technical interview, HR interview" className={controlClass} />
        </Field>

        <h3 className="border-t border-border pt-4 font-semibold sm:col-span-2">Who can apply</h3>
        <Chips label="Branches" options={BRANCHES} value={branches} onChange={setBranches} />
        <Chips label="Graduation years" options={YEARS} value={years} onChange={setYears} />
        <Field label="Minimum CGPA (optional)"><input name="minCgpa" type="number" min={0} max={10} step={0.01} className={controlClass} /></Field>
        <Field label="Maximum backlogs (optional)"><input name="maxBacklogs" type="number" min={0} className={controlClass} /></Field>
        <Field label="Required skills (optional)" hint="Separate skills with commas" className="sm:col-span-2">
          <input name="skills" placeholder="React, SQL" className={controlClass} />
        </Field>

        <div className="flex justify-end gap-2 border-t border-border pt-4 sm:col-span-2">
          <Button type="submit" value="DRAFT" variant="outline" disabled={create.isPending}>Save as draft</Button>
          <Button type="submit" value="OPEN" disabled={create.isPending}>{create.isPending ? 'Saving…' : 'Publish drive'}</Button>
        </div>
      </form>
    </Modal>
  );
}
