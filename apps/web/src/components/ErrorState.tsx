import { AlertTriangle } from 'lucide-react';
import { EmptyState } from './ui/EmptyState';
import { Button } from './ui/Button';

export default function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <EmptyState
      icon={<AlertTriangle className="h-8 w-8" />}
      title="This page could not load"
      description="Check your connection and try again."
      action={<Button variant="outline" onClick={onRetry}>Try again</Button>}
    />
  );
}
