import {
    HardDrive,
    Settings2,
    Server,
    Folder,
} from "lucide-react";

import AppCopyButton from "@/components/common/AppCopyButton";
import DockerIdentityCell from "../DockerIdentityCell";

import DockerResourceTable, {
    type DockerTableColumn,
} from "./DockerResourceTable";

import type {
    DockerVolume,
} from "../../types/docker.types";

interface Props {
    volumes: DockerVolume[];
    loading?: boolean;
    hideMachineColumn?: boolean;
    hasActiveFilters?: boolean;
}

const COLUMNS: DockerTableColumn<DockerVolume>[] = [
    {
        key: "name",
        label: "Volume Name",
        icon: HardDrive,
        className: "min-w-64",

        render: (volume) => (
            <DockerIdentityCell
                type="volume"
                name={volume.volumeName || volume.name}
            />
        ),
    },
    {
        key: "driver",
        label: "Driver",
        icon: Settings2,
        className: "min-w-28",

        render: (volume) => (
            <span className="font-mono text-xs">
                {volume.driver || "-"}
            </span>
        ),
    },
    {
        key: "machine",
        label: "Machine",
        icon: Server,
        className: "min-w-56",

        render: (volume) => (
            <DockerIdentityCell
                type="machine"
                name={volume.machineName || volume.machineId}
                id={volume.machineName ? volume.machineId : undefined}
            />
        ),
    },
    {
        key: "mountpoint",
        label: "Mountpoint",
        icon: Folder,
        className: "min-w-72",

        render: (volume) => (
            <div className="flex items-center gap-1">
                <span
                    title={volume.mountpoint}
                    className="max-w-96 truncate font-mono text-xs text-muted-foreground"
                >
                    {volume.mountpoint || "-"}
                </span>

                {volume.mountpoint && (
                    <AppCopyButton
                        value={volume.mountpoint}
                        label="Mountpoint"
                    />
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
}: Readonly<Props>) {
    const columns = COLUMNS.filter(
        (column) =>
            !hideMachineColumn ||
            column.key !== "machine"
    );

    return (
        <DockerResourceTable
            items={volumes}
            columns={columns}
            loading={loading}
            resourceName="volumes"
            hasActiveFilters={hasActiveFilters}
            getRowKey={(volume, index) =>
                JSON.stringify([
                    volume.machineId,
                    volume.volumeName ||
                    volume.name ||
                    index,
                ])
            }
        />
    );
}