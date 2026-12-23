import { Layers, Fingerprint, Server, HardDrive, Clock3 } from 'lucide-react';

import AppCopyButton from '@/components/common/AppCopyButton';

import DockerIdentityCell from '../DockerIdentityCell';

import DockerResourceTable, {
  type DockerTableColumn,
} from './DockerResourceTable';

import type { DockerImage } from '../../types/docker.types';

import {
  formatDockerBytes,
  formatDockerTimestamp,
} from '../../utils/docker.utils';

import type { DockerManagementTarget } from "../../types/docker.types";

interface Props {
  onAction: (target: DockerManagementTarget) => void;
  images: DockerImage[];
  loading?: boolean;
  hideMachineColumn?: boolean;
  hasActiveFilters?: boolean;
}

const COLUMNS: DockerTableColumn<DockerImage>[] = [
  {
    key: 'repository',
    label: 'Repository & Tag',
    icon: Layers,
    className: 'min-w-56',

    render: (image) => (
      <DockerIdentityCell
        type="image"
        name={`${image.repository || '<none>'}:${image.tag || '<none>'}`}
      />
    ),
  },

  {
    key: 'imageId',
    label: 'Image ID',
    icon: Fingerprint,
    className: 'min-w-36',

    render: (image) => (
      <div className="flex items-center gap-1">
        <span
          title={image.imageId}
          className="text-muted-foreground font-mono text-xs"
        >
          {image.imageId
            ? image.imageId.replace(/^sha256:/, '').slice(0, 12)
            : '-'}
        </span>

        {image.imageId && (
          <AppCopyButton value={image.imageId} label="Image ID" />
        )}
      </div>
    ),
  },

  {
    key: 'machine',
    label: 'Machine',
    icon: Server,
    className: 'min-w-48',

    render: (image) => (
      <DockerIdentityCell
        type="machine"
        name={image.machineName || image.machineId}
        id={image.machineId}
      />
    ),
  },

  {
    key: 'size',
    label: 'Size',
    icon: HardDrive,
    className: 'min-w-28',

    render: (image) => (
      <span className="font-mono text-xs whitespace-nowrap">
        {formatDockerBytes(image.sizeBytes)}
      </span>
    ),
  },

  {
    key: 'created',
    label: 'Created',
    icon: Clock3,
    className: 'min-w-44',

    render: (image) => (
      <span className="text-muted-foreground text-xs whitespace-nowrap">
        {formatDockerTimestamp(image.createdEpochSeconds)}
      </span>
    ),
  },
];

export default function DockerImagesTable({
  images,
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
      items={images}

      columns={columns}

      loading={loading}

      resourceName="images"

      hasActiveFilters={hasActiveFilters}
      onAction={onAction}

      getRowKey={(image, index) =>
        JSON.stringify([
          image.machineId,
          image.imageId ?? image.id ?? index,
          image.repository,
          image.tag,
        ])
      }
    />
  );
}
