import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
    useSyncCloudflareDnsRecordsMutation,
} from "../api/cloudflareDnsRecordApi";

import {
    getErrorMessage,
} from "../utils/dns-record.utils";

import type {
    DnsZoneIdentifier,
} from "../types/dns-record.types";

interface SyncDnsRecordsButtonProps
    extends DnsZoneIdentifier {

    className?: string;

    disabled?: boolean;
}

export function SyncDnsRecordsButton({

    accountId,

    zoneId,

    className,

    disabled,

}: SyncDnsRecordsButtonProps) {

    const [
        syncRecords,
        { isLoading },
    ] = useSyncCloudflareDnsRecordsMutation({

        fixedCacheKey:
            `sync-dns-${accountId}-${zoneId}`,

    });

    const handleSync = async () => {

        try {

            const records = await syncRecords({

                accountId,

                zoneId,

                removeMissing: false,

            }).unwrap();

            toast.success(
                `Synchronization completed. `
                + `${records.length} records returned.`
            );

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to synchronize DNS records"
                )
            );
        }
    };

    return (

        <Button
            variant="outline"
            size="sm"
            className={className}
            disabled={
                disabled
                || isLoading
                || !accountId
                || !zoneId
            }
            onClick={handleSync}
        >

            <RefreshCw
                className={cn(
                    "size-4",
                    isLoading && "animate-spin"
                )}
            />

            {isLoading
                ? "Synchronizing..."
                : "Sync DNS Records"
            }

        </Button>

    );
}