import { Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function MachineNotesIcon({ machineName, hasNotes, onOpen }: Readonly<{
  machineName: string;
  hasNotes: boolean | undefined;
  onOpen: () => void;
}>) {
  const title = hasNotes === undefined ? 'Open notes' : hasNotes ? 'View or edit notes' : 'Add notes';
  return (
    <Button type="button" variant="ghost" size="icon-xs"
      className={cn('shrink-0', hasNotes ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground')}
      title={title}
      aria-label={title + ' for ' + machineName}
      onClick={(event) => { event.stopPropagation(); onOpen(); }}>
      <Info className="size-4" />
    </Button>
  );
}
