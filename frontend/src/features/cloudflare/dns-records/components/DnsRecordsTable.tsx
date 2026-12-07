import { useState } from "react";

import {
    Copy,
    MoreHorizontal,
    Pencil,
    Trash2,
    Info,
    RefreshCw,
    Network,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
    useSyncCloudflareDnsRecordMutation,
} from "../api/cloudflareDnsRecordApi";

import {
    copyToClipboard,
    formatTtl,
    getDnsRecordKey,
    getDnsRecordContent,
    getErrorMessage,
    isTunnelDnsRecord,
} from "../utils/dns-record.utils";

import type {
    CloudflareDnsRecord,
} from "../types/dns-record.types";

import { DnsRecordTypeBadge } from "./DnsRecordTypeBadge";
import { DnsProxyBadge } from "./DnsProxyBadge";
import { DnsProxySwitch } from "./DnsProxySwitch";

import { UpdateDnsRecordModal } from "./UpdateDnsRecordModal";
import { DeleteDnsRecordModal } from "./DeleteDnsRecordModal";
import { DnsRecordDetailsModal } from "./DnsRecordDetailsModal";

interface DnsRecordsTableProps {

    records: CloudflareDnsRecord[];

    selected: Set<string>;

    onSelectionChange: (selected: Set<string>) => void;

    zoneNames: Map<string, string>;
}

type RecordAction = {

    key: string;

    type: "edit" | "delete" | "details";

};

export function DnsRecordsTable({

    records,

    selected,

    onSelectionChange,

    zoneNames,

}: DnsRecordsTableProps) {

    const [action, setAction] =
        useState<RecordAction | null>(null);

    const [
        syncRecord,
        { isLoading: syncing },
    ] = useSyncCloudflareDnsRecordMutation();

    const selectedRecord = records.find(
        (record) => getDnsRecordKey(record) === action?.key
    );

    const allSelected =
        records.length > 0
        && records.every(
            (record) => selected.has(getDnsRecordKey(record))
        );

    const someSelected = records.some(
        (record) => selected.has(getDnsRecordKey(record))
    );

    const toggleRecord = (
        record: CloudflareDnsRecord,
        checked: boolean
    ) => {

        const next = new Set(selected);

        const key = getDnsRecordKey(record);

        if (checked) {

            next.add(key);

        } else {

            next.delete(key);
        }

        onSelectionChange(next);
    };

    const toggleAll = (checked: boolean) => {

        const next = new Set(selected);

        for (const record of records) {

            const key = getDnsRecordKey(record);

            if (checked) {

                next.add(key);

            } else {

                next.delete(key);
            }
        }

        onSelectionChange(next);
    };

    const handleSync = async (
        record: CloudflareDnsRecord
    ) => {

        try {

            await syncRecord({

                accountId: record.accountId,

                zoneId: record.zoneId,

                recordId: record.recordId,

            }).unwrap();

            toast.success("DNS record synchronized");

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to synchronize record"
                )
            );
        }
    };

    const getZoneName = (
        record: CloudflareDnsRecord
    ) =>

        zoneNames.get(
            `${record.accountId}:${record.zoneId}`
        )
        ?? record.zoneName
        ?? "";

    return (

        <>

            <div className="overflow-hidden rounded-lg border">

                <div className="overflow-x-auto">

                    <Table>

                        <TableHeader>

                            <TableRow className="bg-muted/40">

                                <TableHead className="w-10">

                                    <Checkbox
                                        aria-label="Select all visible records"
                                        checked={
                                            allSelected
                                                ? true
                                                : someSelected
                                                    ? "indeterminate"
                                                    : false
                                        }
                                        onCheckedChange={(value) =>
                                            toggleAll(value === true)
                                        }
                                    />

                                </TableHead>

                                <TableHead>Type</TableHead>

                                <TableHead>Name</TableHead>

                                <TableHead>Content</TableHead>

                                <TableHead>Zone</TableHead>

                                <TableHead>Proxy Status</TableHead>

                                <TableHead>Proxy</TableHead>

                                <TableHead>TTL</TableHead>

                                <TableHead>Priority</TableHead>

                                <TableHead className="text-right">

                                    Actions

                                </TableHead>

                            </TableRow>

                        </TableHeader>

                        <TableBody>

                            {records.map((record) => {

                                const key = getDnsRecordKey(record);

                                const content =
                                    getDnsRecordContent(record);

                                return (

                                    <TableRow
                                        key={key}
                                        data-state={
                                            selected.has(key)
                                                ? "selected"
                                                : undefined
                                        }
                                    >

                                        <TableCell>

                                            <Checkbox
                                                checked={selected.has(key)}
                                                aria-label={`Select ${record.name}`}
                                                onCheckedChange={(value) =>
                                                    toggleRecord(
                                                        record,
                                                        value === true
                                                    )
                                                }
                                            />

                                        </TableCell>

                                        <TableCell>

                                            <DnsRecordTypeBadge
                                                type={record.type}
                                            />

                                        </TableCell>

                                        <TableCell>

                                            <div className="min-w-[160px] space-y-1">

                                                <button
                                                    className="text-left font-medium hover:text-primary"
                                                    onClick={() =>
                                                        setAction({
                                                            key,
                                                            type: "details",
                                                        })
                                                    }
                                                >

                                                    {record.name}

                                                </button>

                                                {isTunnelDnsRecord(record) && (

                                                    <Badge
                                                        variant="secondary"
                                                        className="gap-1"
                                                    >

                                                        <Network className="size-3" />

                                                        Tunnel

                                                    </Badge>

                                                )}

                                            </div>

                                        </TableCell>

                                        <TableCell>

                                            <div className="flex items-center gap-2">

                                                <code
                                                    title={content}
                                                    className="block max-w-[280px] truncate text-xs"
                                                >

                                                    {content}

                                                </code>

                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="size-7 shrink-0"
                                                    aria-label="Copy record content"
                                                    onClick={() =>
                                                        copyToClipboard(
                                                            content,
                                                            "DNS content"
                                                        )
                                                    }
                                                >

                                                    <Copy className="size-3.5" />

                                                </Button>

                                            </div>

                                        </TableCell>

                                        <TableCell className="text-xs">

                                            {getZoneName(record) || record.zoneId}

                                        </TableCell>

                                        <TableCell>

                                            <DnsProxyBadge
                                                proxied={record.proxied}
                                                proxiable={record.proxiable}
                                            />

                                        </TableCell>

                                        <TableCell>

                                            <DnsProxySwitch
                                                record={record}
                                            />

                                        </TableCell>

                                        <TableCell>

                                            {formatTtl(record.ttl)}

                                        </TableCell>

                                        <TableCell>

                                            {record.priority ?? "—"}

                                        </TableCell>

                                        <TableCell className="text-right">

                                            <DropdownMenu>

                                                <DropdownMenuTrigger asChild>

                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        aria-label="Record actions"
                                                    >

                                                        <MoreHorizontal className="size-4" />

                                                    </Button>

                                                </DropdownMenuTrigger>

                                                <DropdownMenuContent align="end">

                                                    <DropdownMenuItem
                                                        onClick={() =>
                                                            setAction({
                                                                key,
                                                                type: "details",
                                                            })
                                                        }
                                                    >

                                                        <Info className="size-4" />

                                                        View Details

                                                    </DropdownMenuItem>

                                                    <DropdownMenuItem
                                                        disabled={!getZoneName(record)}
                                                        onClick={() =>
                                                            setAction({
                                                                key,
                                                                type: "edit",
                                                            })
                                                        }
                                                    >

                                                        <Pencil className="size-4" />

                                                        Edit Record

                                                    </DropdownMenuItem>

                                                    <DropdownMenuItem
                                                        disabled={syncing}
                                                        onClick={() =>
                                                            handleSync(record)
                                                        }
                                                    >

                                                        <RefreshCw className="size-4" />

                                                        Synchronize

                                                    </DropdownMenuItem>

                                                    <DropdownMenuItem
                                                        onClick={() =>
                                                            copyToClipboard(
                                                                record.recordId,
                                                                "Record ID"
                                                            )
                                                        }
                                                    >

                                                        <Copy className="size-4" />

                                                        Copy Record ID

                                                    </DropdownMenuItem>

                                                    <DropdownMenuSeparator />

                                                    <DropdownMenuItem
                                                        className="text-destructive"
                                                        onClick={() =>
                                                            setAction({
                                                                key,
                                                                type: "delete",
                                                            })
                                                        }
                                                    >

                                                        <Trash2 className="size-4" />

                                                        Delete

                                                    </DropdownMenuItem>

                                                </DropdownMenuContent>

                                            </DropdownMenu>

                                        </TableCell>

                                    </TableRow>

                                );

                            })}

                        </TableBody>

                    </Table>

                </div>

            </div>

            {selectedRecord && action?.type === "edit" && (

                <UpdateDnsRecordModal
                    record={selectedRecord}
                    zoneName={getZoneName(selectedRecord)}
                    open
                    onOpenChange={(open) => {

                        if (!open) setAction(null);

                    }}
                />

            )}

            {selectedRecord && action?.type === "delete" && (

                <DeleteDnsRecordModal
                    record={selectedRecord}
                    open
                    onOpenChange={(open) => {

                        if (!open) setAction(null);

                    }}
                />

            )}

            {selectedRecord && action?.type === "details" && (

                <DnsRecordDetailsModal
                    record={selectedRecord}
                    open
                    onOpenChange={(open) => {

                        if (!open) setAction(null);

                    }}
                />

            )}

        </>

    );
}