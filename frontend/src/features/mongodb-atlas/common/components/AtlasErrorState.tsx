import { AlertCircle, RefreshCw, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/utils';

import { getAtlasErrorMessage } from '../utils/atlasError.utils';

interface AtlasErrorStateProps {
  error?: unknown;

  title?: string;

  description?: string;

  onRetry?: () => void;

  isRetrying?: boolean;

  className?: string;
}

export default function AtlasErrorState({
  error,

  title = 'Unable to load resources',

  description,

  onRetry,

  isRetrying = false,

  className,
}: AtlasErrorStateProps) {
  const message =
    description ??
    getAtlasErrorMessage(
      error,

      'Something went wrong. Please try again.'
    );

  return (
    <div
      role="alert"

      className={cn(
        `border-destructive/20 bg-destructive/5 flex min-h-64 flex-col
        items-center justify-center gap-4 rounded-lg border p-8 text-center`,

        className
      )}
    >
      <div
        className="bg-destructive/10 flex size-14 items-center justify-center
          rounded-full"
      >
        <AlertCircle className="text-destructive size-7" />
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold">{title}</h3>

        <p className="text-muted-foreground max-w-md text-sm break-words">
          {message}
        </p>
      </div>

      {onRetry && (
        <Button
          type="button"

          variant="outline"

          disabled={isRetrying}

          onClick={onRetry}
        >
          {isRetrying ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 size-4" />
          )}

          {isRetrying ? 'Retrying...' : 'Try Again'}
        </Button>
      )}
    </div>
  );
}
