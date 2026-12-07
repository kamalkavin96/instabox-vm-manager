import {
    Globe,
    Server,
    Network,
    ArrowRight,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
    Card,
    CardHeader,
    CardContent,
    CardFooter,
} from "@/components/ui/card";

import SyncDnsButton from "./SyncDnsButton";

import type { TailscaleDnsConfig }
    from "../types/dns.types";

interface Props {
    accountId: number;
    accountName: string;
    tailnet: string;
    config?: TailscaleDnsConfig;
}

export default function DnsConfigCard({
    accountId,
    accountName,
    tailnet,
    config,
}: Props) {

    const navigate = useNavigate();

    return (
        <Card className="transition-shadow hover:shadow-md">

            <CardHeader>

                <div className="flex items-start justify-between gap-3">

                    <div className="flex min-w-0 items-center gap-3">

                        <div className="rounded-xl bg-muted p-3">
                            <Globe className="size-7" />
                        </div>

                        <div className="min-w-0">

                            <h3 className="truncate font-semibold">
                                {accountName}
                            </h3>

                            <p className="truncate text-xs text-muted-foreground">
                                {tailnet}
                            </p>

                        </div>

                    </div>

                    {!config ? (

                        <Badge variant="outline">
                            Not Synced
                        </Badge>

                    ) : config.magicDnsEnabled ? (

                        <Badge className="border-green-500/30 bg-green-500/10 text-green-600">
                            MagicDNS Enabled
                        </Badge>

                    ) : (

                        <Badge variant="secondary">
                            MagicDNS Disabled
                        </Badge>

                    )}

                </div>

            </CardHeader>

            <CardContent className="space-y-4">

                <div className="grid grid-cols-3 gap-2">

                    <Stat
                        label="Nameservers"
                        value={config?.nameservers.length}
                    />

                    <Stat
                        label="Search Domains"
                        value={config?.searchPaths.length}
                    />

                    <Stat
                        label="Split DNS"
                        value={
                            config
                                ? Object.keys(config.splitDns).length
                                : undefined
                        }
                    />

                </div>

                <div className="space-y-2 rounded-lg border p-3">

                    <div className="flex items-center gap-2 text-sm font-medium">

                        <Server className="size-4" />

                        Global Nameservers

                    </div>

                    <div className="flex flex-wrap gap-1">

                        {config?.nameservers.length ? (

                            config.nameservers.map(server => (

                                <Badge
                                    key={server}
                                    variant="outline"
                                    className="font-mono"
                                >
                                    {server}
                                </Badge>

                            ))

                        ) : (

                            <p className="text-xs text-muted-foreground">
                                No synchronized nameservers
                            </p>

                        )}

                    </div>

                </div>

                <div className="flex items-center gap-2 text-xs text-muted-foreground">

                    <Network className="size-4" />

                    Last Sync: {
                        config?.syncedAt
                            ? new Date(config.syncedAt).toLocaleString()
                            : "Never"
                    }

                </div>

            </CardContent>

            <CardFooter className="gap-2 border-t pt-4">

                <SyncDnsButton
                    accountId={accountId}
                    label="Sync"
                />

                <Button
                    className="flex-1"
                    variant="outline"
                    onClick={() =>
                        navigate(`/tailscale/dns/${accountId}`)
                    }
                >
                    Manage DNS

                    <ArrowRight className="size-4" />

                </Button>

            </CardFooter>

        </Card>
    );
}

function Stat({
    label,
    value,
}: {
    label: string;
    value?: number;
}) {

    return (
        <div className="rounded-lg border bg-muted/30 p-3">

            <p className="text-2xl font-semibold">
                {value ?? "—"}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
                {label}
            </p>

        </div>
    );
}