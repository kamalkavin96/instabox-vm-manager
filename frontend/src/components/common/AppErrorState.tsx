import { AlertCircle, RefreshCw, type LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface AppErrorStateProps {
  title?: string;
  description?: string;
  errorCode?: string | number | null;
  icon?: LucideIcon;
  onRetry?: () => void;
  retryLabel?: string;
  isRetrying?: boolean;
  className?: string;
  compact?: boolean;
}

export function AppErrorState({
  title = 'Something went wrong',
  description = 'Unable to load the requested information.',
  errorCode,
  icon: Icon = AlertCircle,
  onRetry,
  retryLabel = 'Try again',
  isRetrying = false,
  className,
  compact = false,
}: AppErrorStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-4 text-center',
        compact ? 'min-h-32 p-4' : 'min-h-64 p-8',
        className
      )}
    >
      <div
        className="bg-destructive/10 flex size-12 items-center justify-center
          rounded-full"
      >
        <Icon aria-hidden="true" className="text-destructive size-6" />
      </div>

      <div role="alert" className="max-w-md space-y-1">
        <h3 className="text-sm font-semibold">{title}</h3>

        <p className="text-muted-foreground text-sm">{description}</p>

        {errorCode != null && (
          <p className="text-muted-foreground font-mono text-xs">
            Error: {errorCode}
          </p>
        )}
      </div>

      {onRetry && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isRetrying}
          onClick={onRetry}
        >
          <RefreshCw
            aria-hidden="true"
            className={cn('size-4', isRetrying && 'animate-spin')}
          />

          {isRetrying ? 'Retrying...' : retryLabel}
        </Button>
      )}
    </div>
  );
}
