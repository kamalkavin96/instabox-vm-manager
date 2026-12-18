import type { ReactNode } from 'react';
import { Search, RefreshCw, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface AppTableToolbarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  actions?: ReactNode;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  className?: string;
}

export function AppTableToolbar({
  search = '',
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters,
  actions,
  onRefresh,
  isRefreshing = false,
  className,
}: AppTableToolbarProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        {onSearchChange && (
          <div className="relative w-full sm:w-64">
            <Search
              className="text-muted-foreground pointer-events-none absolute
                top-1/2 left-2.5 size-4 -translate-y-1/2"
            />

            <Input
              aria-label={searchPlaceholder}
              value={search}
              placeholder={searchPlaceholder}
              onChange={(event) => onSearchChange(event.target.value)}
              className="pr-8 pl-8"
            />

            {search && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Clear search"
                className="absolute top-1/2 right-1 size-6 -translate-y-1/2"
                onClick={() => onSearchChange('')}
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>
        )}

        {filters}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {onRefresh && (
          <Button
            type="button"
            variant="outline"
            disabled={isRefreshing}
            onClick={onRefresh}
          >
            <RefreshCw
              className={cn(
                'size-4',
                isRefreshing && 'animate-spin motion-reduce:animate-none'
              )}
            />
            Refresh
          </Button>
        )}

        {actions}
      </div>
    </div>
  );
}
