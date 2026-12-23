import { AppJsonViewer } from '@/components/common/AppJsonViewer';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface WorkerJsonPanelProps {
  title: string;
  data: unknown;
  loading?: boolean;
  error?: boolean;
  onRefresh?: () => void;
}

export function WorkerJsonPanel({
  title,
  data,
  loading = false,
  error = false,
  onRefresh,
}: WorkerJsonPanelProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>{title}</CardTitle>
          {onRefresh && (
            <Button
              variant="outline"
              size="icon"
              disabled={loading}
              onClick={onRefresh}
              aria-label="Refresh"
            >
              <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : error ? (
          <div
            className="text-destructive flex items-center gap-2 rounded-lg
              border p-4 text-sm"
          >
            <AlertCircle className="size-4" />
            Unable to load resource.
          </div>
        ) : (
          <AppJsonViewer data={data} title={title} copyable />
        )}
      </CardContent>
    </Card>
  );
}
