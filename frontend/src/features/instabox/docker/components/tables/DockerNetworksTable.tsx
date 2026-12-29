import { Network, Settings2, Globe, Server, Router } from 'lucide-react';

import DockerIdentityCell from '../DockerIdentityCell';
import CompactText from '../../../components/CompactText';


import DockerResourceTable, {
  type DockerTableColumn,
} from './DockerResourceTable';

import type { DockerNetwork } from '../../types/docker.types';

import type { DockerManagementTarget } from "../../types/docker.types";

interface Props {
  onAction: (target: DockerManagementTarget) => void;
  networks: DockerNetwork[];
  loading?: boolean;
  hideMachineColumn?: boolean;
  hasActiveFilters?: boolean;
}

const COLUMNS: DockerTableColumn<DockerNetwork>[] = [
  {
    key: 'network',
    label: 'Network Name & ID',
    icon: Network,
    className: 'min-w-44',

    render: (network) => (
      <DockerIdentityCell
        type="network"
        name={network.networkName || network.name}
        id={String(network.networkId ?? network.id ?? '')}
      />
    ),
  },
  {
    key: 'driver',
    label: 'Driver',
    icon: Settings2,
    className: 'min-w-20',

    render: (network) => (
      <CompactText value={network.driver} className="max-w-20 font-mono" />
    ),
  },
  {
    key: 'scope',
    label: 'Scope',
    icon: Globe,
    className: 'min-w-20',

    render: (network) => (
      <span
        className="border-border bg-muted/30 rounded-sm border px-2 py-1
          text-[10px] font-medium uppercase"
      >
        <CompactText value={network.scope} className="max-w-20 text-[10px]" />
      </span>
    ),
  },
  {
    key: 'machine',
    label: 'Machine',
    icon: Server,
    className: 'min-w-44',

    render: (network) => (
      <DockerIdentityCell
        type="machine"
        name={network.machineName}
        id={network.machineId}
      />
    ),
  },
  {
    key: 'subnet',
    label: 'Subnet',
    icon: Router,
    className: 'min-w-32',

    render: (network) => (
      <CompactText value={network.subnet} className="max-w-32 text-muted-foreground font-mono" />
    ),
  },
];

export default function DockerNetworksTable({
  networks,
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
      items={networks}
      columns={columns}
      loading={loading}
      resourceName="networks"
      hasActiveFilters={hasActiveFilters}
      onAction={onAction}
      getRowKey={(network, index) =>
        JSON.stringify([
          network.machineId,
          network.networkId || network.id || network.networkName || index,
        ])
      }
    />
  );
}
