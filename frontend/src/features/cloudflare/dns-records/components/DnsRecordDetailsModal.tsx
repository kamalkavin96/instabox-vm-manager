import {
    Copy,
    RefreshCw,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";

import {
    useGetCloudflareDnsRecordDetailsQuery,
    useSyncCloudflareDnsRecordMutation,
} from "../api/cloudflareDnsRecordApi";

import {
    copyToClipboard,
    formatDate,
    formatTtl,
    getErrorMessage,
    getDnsRecordContent,
} from "../utils/dns-record.utils";

import type {
    CloudflareDnsRecord,
} from "../types/dns-record.types";

import { DnsRecordTypeBadge } from "./DnsRecordTypeBadge";
import { DnsProxyBadge } from "./DnsProxyBadge";

interface DnsRecordDetailsModalProps {

    record: CloudflareDnsRecord;

    open: boolean;

    onOpenChange: (open: boolean) => void;
}

export function DnsRecordDetailsModal({

    record,

    open,

    onOpenChange,

}: DnsRecordDetailsModalProps) {

    const params = {

        accountId: record.accountId,

        zoneId: record.zoneId,

        recordId: record.recordId,

    };

    const detailsQuery =
        useGetCloudflareDnsRecordDetailsQuery(params, {

            skip: !open,

        });

    const [
        syncRecord,
        { isLoading: syncing },
    ] = useSyncCloudflareDnsRecordMutation();

    const handleSync = async () => {

        try {

            await syncRecord(params).unwrap();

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

    const rows = [

        ["Database ID", record.id],

        ["Record ID", record.recordId],

        ["Account ID", record.accountId],

        ["Zone ID", record.zoneId],

        ["Zone", record.zoneName],

        ["Name", record.name],

        ["Content", getDnsRecordContent(record)],

        ["TTL", formatTtl(record.ttl)],

        ["Priority", record.priority],

        ["Comment", record.comment],

        ["Tags", record.tags?.join(", ")],

        ["Created", formatDate(record.recordCreatedAt)],

        ["Updated", formatDate(record.recordUpdatedAt)],

        ["Last Synced", formatDate(record.syncedAt)],

    ];

    return (

        <Dialog
            open={open}
            onOpenChange={onOpenChange}
        >

            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[750px]">

                <DialogHeader>

                    <DialogTitle>

                        DNS Record Details

                    </DialogTitle>

                    <DialogDescription>

                        {record.name}

                    </DialogDescription>

                </DialogHeader>

                <div className="flex flex-wrap items-center gap-2">

                    <DnsRecordTypeBadge type={record.type} />

                    <DnsProxyBadge
                        proxied={record.proxied}
                        proxiable={record.proxiable}
                    />

                    <Button
                        size="sm"
                        variant="outline"
                        disabled={syncing}
                        onClick={handleSync}
                    >

                        <RefreshCw
                            className={
                                syncing
                                    ? "size-4 animate-spin"
                                    : "size-4"
                            }
                        />

                        Synchronize

                    </Button>

                </div>

                <div className="rounded-lg border p-4">

                    {rows.map(([label, value]) => (

                        <div
                            key={String(label)}
                            className="flex flex-wrap justify-between gap-2 border-b py-2 text-sm last:border-b-0"
                        >

                            <span className="text-muted-foreground">

                                {label}

                            </span>

                            <span className="max-w-full break-all font-medium">

                                {value ?? "—"}

                            </span>

                        </div>

                    ))}

                </div>

                <div className="space-y-3">

                    <div className="flex items-center justify-between">

                        <h3 className="font-semibold">

                            Raw JSON Metadata

                        </h3>

                        <Button
                            size="sm"
                            variant="outline"
                            disabled={!detailsQuery.currentData}
                            onClick={() =>
                                copyToClipboard(
                                    JSON.stringify(
                                        detailsQuery.currentData,
                                        null,
                                        2
                                    ),
                                    "DNS record JSON"
                                )
                            }
                        >

                            <Copy className="size-4" />

                            Copy JSON

                        </Button>

                    </div>

                    {detailsQuery.isFetching ? (

                        <Skeleton className="h-48" />

                    ) : detailsQuery.isError ? (

                        <Button
                            variant="outline"
                            onClick={() => detailsQuery.refetch()}
                        >

                            Retry Metadata

                        </Button>

                    ) : (

                        <pre className="max-h-[350px] overflow-auto rounded-lg border bg-muted/40 p-4 text-xs">

                            {JSON.stringify(
                                detailsQuery.currentData,
                                null,
                                2
                            )}

                        </pre>

                    )}

                </div>

            </DialogContent>

        </Dialog>

    );
}