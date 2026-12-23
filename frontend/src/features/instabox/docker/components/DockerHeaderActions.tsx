import { RefreshCw, RefreshCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface Props {
  fetching: boolean;
  syncing: boolean;
  onRefresh: () => void;
  onSync: () => void;
}

export default function DockerHeaderActions({
  fetching,
  syncing,
  onRefresh,
  onSync,
}: Readonly<Props>) {
  const busy = fetching || syncing;

  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button variant="outline" size="sm" className="h-7 px-2 text-xs" disabled={busy} onClick={onRefresh}>
        <RefreshCw
          className={cn('text-primary size-3.5', fetching && 'animate-spin')}
        />

        Reload
      </Button>

      <Button size="sm" className="h-7 px-2 text-xs" disabled={busy} onClick={onSync}>
        <RefreshCcw className={cn('size-3.5', syncing && 'animate-spin')} />

        Sync
      </Button>
    </div>
  );
}
