import { Clock3, Globe, Cable } from 'lucide-react';

import { TableRow, TableCell } from '@/components/ui/table';

import PortIdentityCell from './PortIdentityCell';
import CompactText from '../../components/CompactText';

import PortAccessBadge from './PortAccessBadge';
import PortRowActions from './PortRowActions';

import type { MachinePort } from '../types/port.types';

import { formatPortDate, getSafePortUrl } from '../utils/port.utils';

interface Props {
  port: MachinePort;
  hideMachineColumn?: boolean;
  onRename: (port: MachinePort) => void;
  onDelete: (port: MachinePort) => void;
}

export default function PortTableRow({
  port,
  hideMachineColumn = false,
  onRename,
  onDelete,
}: Readonly<Props>) {
  const safeUrl = getSafePortUrl(port.url);

  return (
    <TableRow className="hover:bg-muted/40">
      {/* Port name and ID */}
      <TableCell className="py-1.5">
        <PortIdentityCell type="port" name={port.portName} id={port.portId} />
      </TableCell>

      {/* Port number */}
      <TableCell>
        <span
          className="border-border bg-muted/50 inline-flex rounded-sm border
            px-2 py-1 font-mono text-xs font-semibold"
        >
          {port.portNumber ?? '-'}
        </span>
      </TableCell>

      {/* Machine */}
      {!hideMachineColumn && (
        <TableCell>
          <PortIdentityCell
            type="machine"
            name={port.machineName}
            id={port.machineId}
          />
        </TableCell>
      )}

      {/* URL */}
      <TableCell>
        {safeUrl ? (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={port.url ?? ''}
            className="text-primary flex max-w-40 items-center gap-1.5 text-xs
              hover:underline"
          >
            <Globe className="size-3.5 shrink-0" />

            <span className="min-w-0 truncate">{port.url}</span>
          </a>
        ) : (
          <CompactText value={port.url} className="max-w-40 text-muted-foreground" />
        )}
      </TableCell>

      {/* Protocol */}
      <TableCell>
        <span
          className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap"
        >
          <Cable className="text-muted-foreground size-3.5" />

          <CompactText value={port.protocol?.toUpperCase()} />
        </span>
      </TableCell>

      {/* Access */}
      <TableCell>
        <PortAccessBadge access={port.access} />
      </TableCell>

      {/* Created time */}
      <TableCell>
        <span
          className="text-muted-foreground inline-flex items-center gap-1.5
            text-xs whitespace-nowrap"
        >
          <Clock3 className="size-3.5" />

          <CompactText value={formatPortDate(port.createdAt)} fullValue={port.createdAt} />
        </span>
      </TableCell>

      {/* Actions */}
      <TableCell>
        <PortRowActions port={port} onRename={onRename} onDelete={onDelete} />
      </TableCell>
    </TableRow>
  );
}
