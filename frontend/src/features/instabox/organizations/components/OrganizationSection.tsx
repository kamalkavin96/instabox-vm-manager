import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

interface Props {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

export default function OrganizationSection({
  title,
  description,
  icon: Icon,
  actions,
  children,
  className,
  contentClassName,
}: Readonly<Props>) {
  return (
    <section
      className={cn(
        'overflow-hidden rounded-md',
        'border-border bg-card border',
        className
      )}
    >
      <div
        className="border-border flex flex-wrap items-center justify-between
          gap-3 border-b px-5 py-4"
      >
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <div
              className="bg-primary/10 text-primary flex size-9 shrink-0
                items-center justify-center rounded-md"
            >
              <Icon className="size-5" />
            </div>
          )}

          <div className="min-w-0">
            <h2 className="text-sm font-semibold">{title}</h2>

            {description && (
              <p className="text-muted-foreground mt-1 text-xs">
                {description}
              </p>
            )}
          </div>
        </div>

        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>

      <div className={cn('p-5', contentClassName)}>{children}</div>
    </section>
  );
}
