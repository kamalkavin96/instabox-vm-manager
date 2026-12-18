import {
  Container,
  Layers,
  Server,
  Activity,
  Network,
  HeartPulse,
} from 'lucide-react';

import DockerIdentityCell from '../DockerIdentityCell';
import DockerStateBadge from '../DockerStateBadge';
import DockerHealthBadge from '../DockerHealthBadge';

import DockerResourceTable, {
  type DockerTableColumn,
} from './DockerResourceTable';

import type { DockerContainer } from '../../types/docker.types';

interface Props {
  containers: DockerContainer[];
  loading?: boolean;
  hideMachineColumn?: boolean;
  hasActiveFilters?: boolean;
}

const COLUMNS: DockerTableColumn<DockerContainer>[] = [
  {
    key: 'container',
    label: 'Container Name & ID',
    icon: Container,
    className: 'min-w-56',

    render: (container) => (
      <DockerIdentityCell
        type="container"
        name={container.containerName}
        id={container.containerId}
      />
    ),
  },

  {
    key: 'image',
    label: 'Image',
    icon: Layers,
    className: 'min-w-40',

    render: (container) => (
      <span className="font-mono text-xs whitespace-nowrap">
        {container.image || '-'}
      </span>
    ),
  },

  {
    key: 'machine',
    label: 'Machine',
    icon: Server,
    className: 'min-w-48',

    render: (container) => (
      <DockerIdentityCell
        type="machine"
        name={container.machineName || container.machineId}
        id={container.machineId}
      />
    ),
  },

  {
    key: 'state',
    label: 'State / Status',
    icon: Activity,
    className: 'min-w-36',

    render: (container) => <DockerStateBadge container={container} />,
  },

  {
    key: 'health',
    label: 'Health',
    icon: HeartPulse,
    className: 'min-w-28',

    render: (container) => (
      <DockerHealthBadge healthStatus={container.healthStatus} />
    ),
  },

  {
    key: 'ports',
    label: 'Ports',
    icon: Network,
    className: 'min-w-48',

    render: (container) => (
      <div className="flex flex-col gap-1">
        {container.portMappings.length > 0 ? (
          container.portMappings.map((port, index) => (
            <div
              key={port.id ?? index}
              className="flex flex-wrap items-center gap-1 font-mono text-xs
                whitespace-nowrap"
            >
              {port.publicPort != null && (
                <>
                  <span className="text-foreground font-semibold">
                    {port.publicPort}
                  </span>

                  <span className="text-muted-foreground">→</span>
                </>
              )}

              <span className="text-muted-foreground">
                {port.privatePort ?? '-'}/{port.portType || 'tcp'}
              </span>

              {port.ipAddress && (
                <span className="text-muted-foreground text-[10px]">
                  ({port.ipAddress})
                </span>
              )}
            </div>
          ))
        ) : (
          <span className="text-muted-foreground text-xs">-</span>
        )}
      </div>
    ),
  },
];

export default function DockerContainersTable({
  containers,
  loading,
  hideMachineColumn = false,
  hasActiveFilters,
}: Readonly<Props>) {
  const columns = COLUMNS.filter(
    (column) => !hideMachineColumn || column.key !== 'machine'
  );

  return (
    <DockerResourceTable
      items={containers}

      columns={columns}

      loading={loading}

      resourceName="containers"

      hasActiveFilters={hasActiveFilters}

      getRowKey={(container, index) =>
        JSON.stringify([
          container.machineId,
          container.containerId ?? container.id ?? index,
        ])
      }
    />
  );
}
