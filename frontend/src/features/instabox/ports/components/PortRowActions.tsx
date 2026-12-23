import { Pencil, ExternalLink, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import AppCopyButton from '@/components/common/AppCopyButton';

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

import type { MachinePort } from '../types/port.types';
import { getSafePortUrl } from '../utils/port.utils';

interface Props {
  port: MachinePort;
  onRename: (port: MachinePort) => void;
  onDelete: (port: MachinePort) => void;
}

export default function PortRowActions({ port, onRename, onDelete }: Readonly<Props>) {
  const safeUrl = getSafePortUrl(port.url);

  return (
    <div className="flex items-center justify-end gap-1">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label="Rename port"
            disabled={!port.machineId || port.portNumber == null}
            onClick={() => onRename(port)}
          >
            <Pencil className="size-3.5 text-amber-600 dark:text-amber-400" />
          </Button>
        </TooltipTrigger>

        <TooltipContent>Rename Port</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-destructive hover:text-destructive"
            aria-label="Delete port"
            disabled={!port.machineId || !port.portId || port.portNumber == null}
            onClick={() => onDelete(port)}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Delete Port</TooltipContent>
      </Tooltip>

      {port.url && <AppCopyButton value={port.url} label="Port URL" />}

      {safeUrl && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="size-7" asChild>
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open port URL"
              >
                <ExternalLink className="text-primary size-3.5" />
              </a>
            </Button>
          </TooltipTrigger>

          <TooltipContent>Open URL</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
