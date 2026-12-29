import { HardDrive, Settings2, Server, Folder } from 'lucide-react';

import AppCopyButton from '@/components/common/AppCopyButton';
import DockerIdentityCell from '../DockerIdentityCell';
import CompactText from '../../../components/CompactText';


import DockerResourceTable, {
  type DockerTableColumn,
} from './DockerResourceTable';

import type { DockerVolume } from '../../types/docker.types';

import type { DockerManagementTarget } from "../../types/docker.types";

interface Props {
  onAction: (target: DockerManagementTarget) => void;
  volumes: DockerVolume[];
  loading?: boolean;
  hideMachineColumn?: boolean;
  hasActiveFilters?: boolean;
}

const COLUMNS: DockerTableColumn<DockerVolume>[] = [
  {
    key: 'name',
    label: 'Volume Name',
    icon: HardDrive,
    className: 'min-w-44',

    render: (volume) => (
      <DockerIdentityCell
        type="volume"
        name={volume.volumeName || volume.name}
      />
    ),
  },
  {
    key: 'driver',
    label: 'Driver',
    icon: Settings2,
    className: 'min-w-20',

    render: (volume) => (
      <CompactText value={volume.driver} className="max-w-20 font-mono" />
    ),
  },
  {
    key: 'machine',
    label: 'Machine',
    icon: Server,
    className: 'min-w-44',

    render: (volume) => (
      <DockerIdentityCell
        type="machine"
        name={volume.machineName}
        id={volume.machineId}
      />
    ),
  },
  {
    key: 'mountpoint',
    label: 'Mountpoint',
    icon: Folder,
    className: 'min-w-40',

    render: (volume) => (
      <div className="flex items-center gap-1">
        <span
          title={volume.mountpoint}
          className="text-muted-foreground max-w-36 truncate font-mono text-xs"
        >
          {volume.mountpoint || '-'}
        </span>

        {volume.mountpoint && (
          <AppCopyButton value={volume.mountpoint} label="Mountpoint" />
        )}
      </div>
    ),
  },
];

export default function DockerVolumesTable({
  volumes,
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
      items={volumes}
      columns={columns}
      loading={loading}
      resourceName="volumes"
      hasActiveFilters={hasActiveFilters}
      onAction={onAction}
      getRowKey={(volume, index) =>
        JSON.stringify([
          volume.machineId,
          volume.volumeName || volume.name || index,
        ])
      }
    />
  );
}
