import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface Props {
  value?: string | number | null;
  className?: string;
  fullValue?: string | null;
}

export default function CompactText({ value, className, fullValue }: Readonly<Props>) {
  const text = value == null || value === '' ? '—' : String(value);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className={cn('block min-w-0 max-w-36 truncate text-xs', className)}>
          {text}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[min(28rem,90vw)] whitespace-pre-wrap break-all">
        {fullValue || text}
      </TooltipContent>
    </Tooltip>
  );
}
