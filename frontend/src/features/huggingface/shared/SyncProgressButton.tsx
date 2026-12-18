import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function SyncProgressButton({ progress, count, onClick, disabled, scoped }: {
  progress: { completed: number; total: number } | null;
  count: number; onClick: () => void; disabled?: boolean; scoped?: boolean;
}) {
  return <Button variant="outline" className="w-32 shrink-0 whitespace-nowrap tabular-nums" disabled={!!progress || count === 0 || disabled} onClick={onClick}
    aria-label={progress ? `Synchronizing ${progress.completed} of ${progress.total} accounts` : scoped ? 'Sync account' : 'Sync all accounts'}
    aria-busy={!!progress}>
    <RefreshCw className={`size-4 ${progress ? 'animate-spin' : ''}`} />
    {progress ? <span role="status">{progress.completed}/{progress.total}</span> : scoped ? 'Sync account' : 'Sync all'}
  </Button>;
}
