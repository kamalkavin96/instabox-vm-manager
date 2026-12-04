import { Clock3, Globe, Cable } from "lucide-react";

import {
    TableRow,
    TableCell,
} from "@/components/ui/table";

import PortIdentityCell from "./PortIdentityCell";
import PortAccessBadge from "./PortAccessBadge";
import PortRowActions from "./PortRowActions";

import type { MachinePort } from "../types/port.types";

import {
    formatPortDate,
    getSafePortUrl,
} from "../utils/port.utils";

interface Props {
    port: MachinePort;
    hideMachineColumn?: boolean;
    onRename: (port: MachinePort) => void;
}

export default function PortTableRow({
    port,
    hideMachineColumn = false,
    onRename,
}: Readonly<Props>) {
    const safeUrl = getSafePortUrl(port.url);

    return (
        <TableRow className="hover:bg-muted/40">

            {/* Port name and ID */}
            <TableCell className="py-2">
                <PortIdentityCell
                    type="port"
                    name={port.portName}
                    id={port.portId}
                />
            </TableCell>

            {/* Port number */}
            <TableCell>
                <span className="inline-flex rounded-sm border border-border bg-muted/50 px-2 py-1 font-mono text-xs font-semibold">
                    {port.portNumber ?? "-"}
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
                        title={port.url ?? ""}
                        className="flex max-w-80 items-center gap-1.5 text-xs text-primary hover:underline"
                    >
                        <Globe className="size-3.5 shrink-0" />

                        <span className="truncate">
                            {port.url}
                        </span>
                    </a>
                ) : (
                    <span className="text-xs text-muted-foreground">
                        {port.url || "-"}
                    </span>
                )}
            </TableCell>

            {/* Protocol */}
            <TableCell>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs">
                    <Cable className="size-3.5 text-muted-foreground" />

                    {port.protocol?.toUpperCase() || "-"}
                </span>
            </TableCell>

            {/* Access */}
            <TableCell>
                <PortAccessBadge access={port.access} />
            </TableCell>

            {/* Created time */}
            <TableCell>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground">
                    <Clock3 className="size-3.5" />

                    {formatPortDate(port.createdAt)}
                </span>
            </TableCell>

            {/* Actions */}
            <TableCell>
                <PortRowActions
                    port={port}
                    onRename={onRename}
                />
            </TableCell>
        </TableRow>
    );
}