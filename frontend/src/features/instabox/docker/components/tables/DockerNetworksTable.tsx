import {
    Network,
    Settings2,
    Globe,
    Server,
    Router,
} from "lucide-react";

import DockerIdentityCell from "../DockerIdentityCell";

import DockerResourceTable, {
    type DockerTableColumn,
} from "./DockerResourceTable";

import type {
    DockerNetwork,
} from "../../types/docker.types";

interface Props {
    networks: DockerNetwork[];
    loading?: boolean;
    hideMachineColumn?: boolean;
    hasActiveFilters?: boolean;
}

const COLUMNS: DockerTableColumn<DockerNetwork>[] = [
    {
        key: "network",
        label: "Network Name & ID",
        icon: Network,
        className: "min-w-64",

        render: (network) => (
            <DockerIdentityCell
                type="network"
                name={network.networkName || network.name}
                id={String(network.networkId ?? network.id ?? "")}
            />
        ),
    },
    {
        key: "driver",
        label: "Driver",
        icon: Settings2,
        className: "min-w-28",

        render: (network) => (
            <span className="font-mono text-xs">
                {network.driver || "-"}
            </span>
        ),
    },
    {
        key: "scope",
        label: "Scope",
        icon: Globe,
        className: "min-w-28",

        render: (network) => (
            <span className="rounded-sm border border-border bg-muted/30 px-2 py-1 text-[10px] font-medium uppercase">
                {network.scope || "-"}
            </span>
        ),
    },
    {
        key: "machine",
        label: "Machine",
        icon: Server,
        className: "min-w-56",

        render: (network) => (
            <DockerIdentityCell
                type="machine"
                name={network.machineName || network.machineId}
                id={network.machineName ? network.machineId : undefined}
            />
        ),
    },
    {
        key: "subnet",
        label: "Subnet",
        icon: Router,
        className: "min-w-44",

        render: (network) => (
            <span className="font-mono text-xs text-muted-foreground">
                {network.subnet || "-"}
            </span>
        ),
    },
];

export default function DockerNetworksTable({
    networks,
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
            items={networks}
            columns={columns}
            loading={loading}
            resourceName="networks"
            hasActiveFilters={hasActiveFilters}
            getRowKey={(network, index) =>
                JSON.stringify([
                    network.machineId,
                    network.networkId ||
                    network.id ||
                    network.networkName ||
                    index,
                ])
            }
        />
    );
}