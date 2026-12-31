import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import AppCopyButton from '@/components/common/AppCopyButton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import CompactText from './CompactText';

interface Props {
  name?: string | null;
  id?: string | null;
  fallbackName: string;
  label: string;
  icon: LucideIcon;
  accent: string;
  to?: string;
  showCopy?: boolean;
  className?: string;
  beforeNavigate?: () => boolean;
  nameAction?: ReactNode;
}

export default function CompactIdentityCell({
  name, id, fallbackName, label, icon: Icon, accent, to, showCopy = true, className, beforeNavigate, nameAction,
}: Readonly<Props>) {
  const displayName = name?.trim() ? name : fallbackName;
  const identity = id?.trim() ? id : undefined;
  return (
    <div className={cn('flex w-40 max-w-full min-w-0 items-center gap-1.5', className)}
      onClick={event => event.stopPropagation()}>
      <div aria-hidden="true" className={cn('flex size-7 shrink-0 items-center justify-center rounded-md border', accent)}>
        <Icon className="size-3.5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-0.5">
          <div className="min-w-0">
        <Tooltip>
          <TooltipTrigger asChild>
            {to ? (
              <Link to={to} className="block min-w-0 truncate text-xs font-semibold text-primary hover:underline focus-visible:underline"
                aria-label={`Open ${label}: ${displayName}${identity ? ' (' + identity + ')' : ''}`}
                onClick={event => {
                  event.stopPropagation();
                  if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey &&
                      beforeNavigate && !beforeNavigate()) event.preventDefault();
                }}>
                {displayName}
              </Link>
            ) : (
              <span tabIndex={0} className="block min-w-0 truncate text-xs font-semibold">{displayName}</span>
            )}
          </TooltipTrigger>
          <TooltipContent className="max-w-[min(28rem,90vw)] whitespace-normal break-all">
            <div>
              <div>{displayName}</div>
              {identity && <div className="mt-1 font-mono text-[10px]">{identity}</div>}
            </div>
          </TooltipContent>
        </Tooltip>
          </div>
          {nameAction}
        </div>
        {identity && (
          <div className="flex min-w-0 items-center gap-0.5">
            <CompactText value={identity} className="max-w-none flex-1 font-mono text-[10px] text-muted-foreground select-text" />
            {showCopy && <AppCopyButton value={identity} label={label + ' ID'} className="size-5" />}
          </div>
        )}
      </div>
    </div>
  );
}
