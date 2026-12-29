import {
  Container,
  Layers,
  Server,
  Activity,
  Network,
  HeartPulse,
} from 'lucide-react';

import DockerIdentityCell from '../DockerIdentityCell';
import CompactText from '../../../components/CompactText';

import DockerStateBadge from '../DockerStateBadge';
import DockerHealthBadge from '../DockerHealthBadge';

import DockerResourceTable, {
  type DockerTableColumn,
} from './DockerResourceTable';

import type { DockerContainer } from '../../types/docker.types';

import type { DockerManagementTarget } from "../../types/docker.types";

interface Props {
  onAction: (target: DockerManagementTarget) => void;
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
    className: 'min-w-44',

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
    className: 'min-w-36',

    render: (container) => (
      <CompactText value={container.image} className="max-w-32 font-mono" />
    ),
  },

  {
    key: 'machine',
    label: 'Machine',
    icon: Server,
    className: 'min-w-44',

    render: (container) => (
      <DockerIdentityCell
        type="machine"
        name={container.machineName}
        id={container.machineId}
      />
    ),
  },

  {
    key: 'state',
    label: 'State / Status',
    icon: Activity,
    className: 'min-w-24',

    render: (container) => <DockerStateBadge container={container} />,
  },

  {
    key: 'health',
    label: 'Health',
    icon: HeartPulse,
    className: 'min-w-24',

    render: (container) => (
      <DockerHealthBadge healthStatus={container.healthStatus} />
    ),
  },

  {
    key: 'ports',
    label: 'Ports',
    icon: Network,
    className: 'min-w-32',

    render: (container) => {
      const mappings = container.portMappings.map(port => (port.publicPort != null ? port.publicPort + ' → ' : '') + (port.privatePort ?? '-') + '/' + (port.portType || 'tcp') + (port.ipAddress ? ' (' + port.ipAddress + ')' : ''));
      return <div className="flex items-center gap-1 whitespace-nowrap font-mono text-[11px]" title={mappings.join('\n')}>
        {mappings.length ? <><span className="max-w-28 truncate rounded border px-1 py-0.5">{mappings[0]}</span>{mappings.length>1&&<span className="rounded bg-muted px-1.5 text-muted-foreground">+{mappings.length-1}</span>}</> : <span className="text-muted-foreground">—</span>}
      </div>;
    },
  },
];

export default function DockerContainersTable({
  containers,
  loading,
  hideMachineColumn = false,
  hasActiveFilters,
  onAction,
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
      onAction={onAction}

      getRowKey={(container, index) =>
        JSON.stringify([
          container.machineId,
          container.containerId ?? container.id ?? index,
        ])
      }
    />
  );
}
