import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";

import {
    useUpdateCloudflareDnsProxyMutation,
} from "../api/cloudflareDnsRecordApi";

import {
    getErrorMessage,
    isTunnelDnsRecord,
} from "../utils/dns-record.utils";

import type {
    CloudflareDnsRecord,
} from "../types/dns-record.types";

export function DnsProxySwitch({
    record,
}: {
    record: CloudflareDnsRecord;
}) {

    const [
        updateProxy,
        { isLoading },
    ] = useUpdateCloudflareDnsProxyMutation();

    const tunnelRecord = isTunnelDnsRecord(record);

    const handleChange = async (proxied: boolean) => {

        if (record.proxiable !== true) return;

        if (
            !proxied
            && !window.confirm(
                `Disable Cloudflare proxy for ${record.name}? `
                + "This may expose the origin or interrupt connectivity."
            )
        ) {
            return;
        }

        try {

            await updateProxy({

                accountId: record.accountId,

                zoneId: record.zoneId,

                recordId: record.recordId,

                proxied,

            }).unwrap();

            toast.success(
                proxied
                    ? "Cloudflare proxy enabled"
                    : "DNS-only mode enabled"
            );

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to update proxy status"
                )
            );
        }
    };

    return (

        <div className="flex items-center gap-2">

            <Switch
                checked={record.proxied === true}
                disabled={
                    isLoading
                    || record.proxiable !== true
                    || record.proxied == null
                    || tunnelRecord
                }
                aria-label={`Proxy ${record.name}`}
                onCheckedChange={handleChange}
            />

            {isLoading && (

                <Loader2 className="size-3.5 animate-spin" />

            )}

        </div>

    );
}