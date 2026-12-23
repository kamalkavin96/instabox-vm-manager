import { AppJsonViewer } from '@/components/common/AppJsonViewer';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface Props {
  title: string;
  data: unknown;
  loading: boolean;
  error: boolean;
  onRefresh: () => void;
}

export function MeshJsonPanel({
  title,
  data,
  loading,
  error,
  onRefresh,
}: Props) {
  return (
    <div className="space-y-4 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>

        <Button
          variant="outline"
          size="sm"
          disabled={loading}
          onClick={onRefresh}
        >
          <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-48" />
      ) : error ? (
        <p className="text-destructive text-sm">
          Unable to retrieve {title.toLowerCase()}.
        </p>
      ) : (
        <AppJsonViewer data={data} title={title} copyable />
      )}
    </div>
  );
}
