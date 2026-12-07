import { useState } from "react";

import {
    Cloud,
    Network,
    Loader2,
    ArrowRight,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    useGetCloudflareTunnelsByAccountQuery,
} from "../../tunnels/api/cloudflareTunnelApi";

import {
    useCreateCloudflareTunnelDnsMutation,
} from "../api/cloudflareDnsRecordApi";

import {
    tunnelDnsSchema,
} from "../schemas/dns-record.schema";

import {
    normalizeDnsName,
    getErrorMessage,
    isNameInsideZone,
} from "../utils/dns-record.utils";

import type {
    DnsZoneIdentifier,
} from "../types/dns-record.types";

interface CreateTunnelDnsModalProps
    extends DnsZoneIdentifier {

    zoneName: string;

    open: boolean;

    onOpenChange: (open: boolean) => void;
}

function TunnelDnsForm({

    accountId,

    zoneId,

    zoneName,

    onOpenChange,

}: CreateTunnelDnsModalProps) {

    const [hostname, setHostname] = useState("");

    const [tunnelId, setTunnelId] = useState("");

    const [comment, setComment] = useState("");

    const tunnelsQuery =
        useGetCloudflareTunnelsByAccountQuery(accountId);

    const tunnels = (
        tunnelsQuery.currentData ?? []
    ).filter(
        (tunnel) =>
            !tunnel.tunnelDeletedAt
            && tunnel.status !== "deleted"
    );

    const selectedTunnel = tunnels.find(
        (tunnel) => tunnel.tunnelId === tunnelId
    );

    const [
        createTunnelDns,
        { isLoading },
    ] = useCreateCloudflareTunnelDnsMutation();

    const fullHostname = hostname.trim()
        ? normalizeDnsName(hostname, zoneName)
        : "";

    const handleCreate = async () => {

        const validation = tunnelDnsSchema.safeParse({

            hostname,

            tunnelId,

            comment,

        });

        if (!validation.success) {

            toast.error(
                validation.error.issues[0].message
            );

            return;
        }

        if (
            !selectedTunnel
            || fullHostname.length > 253
            || !isNameInsideZone(fullHostname, zoneName)
        ) {

            toast.error("Invalid hostname or tunnel");

            return;
        }

        try {

            await createTunnelDns({

                accountId,

                zoneId,

                body: {

                    hostname: fullHostname,

                    tunnelId,

                    comment: comment.trim()
                        || `Tunnel: ${selectedTunnel.name}`,

                },

            }).unwrap();

            toast.success("Tunnel DNS record created");

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to create tunnel DNS record"
                )
            );
        }
    };

    return (

        <div className="space-y-5">

            <div className="space-y-2">

                <Label>Zone</Label>

                <Input
                    value={zoneName}
                    readOnly
                />

            </div>

            <div className="space-y-2">

                <Label htmlFor="tunnel-hostname">

                    Hostname

                </Label>

                <Input
                    id="tunnel-hostname"
                    value={hostname}
                    disabled={isLoading}
                    placeholder="jenkins"
                    onChange={(event) =>
                        setHostname(event.target.value)
                    }
                />

                {fullHostname && (

                    <p className="text-xs text-muted-foreground">

                        {fullHostname}

                    </p>

                )}

            </div>

            <div className="space-y-2">

                <Label>Select Tunnel</Label>

                <Select
                    value={tunnelId}
                    onValueChange={setTunnelId}
                    disabled={
                        isLoading
                        || tunnelsQuery.isFetching
                    }
                >

                    <SelectTrigger className="w-full">

                        <SelectValue placeholder="Select Cloudflare tunnel" />

                    </SelectTrigger>

                    <SelectContent>

                        {tunnels.map((tunnel) => (

                            <SelectItem
                                key={tunnel.tunnelId}
                                value={tunnel.tunnelId}
                            >

                                {tunnel.name}

                                {" — "}

                                {tunnel.status ?? "Unknown"}

                            </SelectItem>

                        ))}

                    </SelectContent>

                </Select>

                {tunnelsQuery.isError && (

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => tunnelsQuery.refetch()}
                    >

                        Retry Tunnels

                    </Button>

                )}

                {!tunnelsQuery.isFetching
                    && tunnels.length === 0
                    && (

                        <p className="text-xs text-muted-foreground">

                            No tunnels found. Synchronize or create a
                            tunnel in this Cloudflare account.

                        </p>

                    )}

            </div>

            {selectedTunnel && (

                <div className="space-y-3 rounded-lg border bg-muted/30 p-4">

                    <div className="flex flex-wrap items-center gap-2">

                        <Badge variant="secondary">

                            CNAME

                        </Badge>

                        <Badge className="bg-orange-500 text-white">

                            <Cloud className="mr-1 size-3" />

                            Proxied

                        </Badge>

                        <Badge variant="outline">

                            TTL: Auto

                        </Badge>

                    </div>

                    <p className="break-all text-sm font-medium">

                        {fullHostname || "Your hostname"}

                    </p>

                    <ArrowRight className="size-4 text-muted-foreground" />

                    <code className="block break-all text-xs">

                        {selectedTunnel.tunnelId}.cfargotunnel.com

                    </code>

                    <p className="text-xs text-muted-foreground">

                        Tunnel status: {selectedTunnel.status ?? "Unknown"}

                    </p>

                </div>

            )}

            <div className="space-y-2">

                <Label>Comment</Label>

                <Textarea
                    value={comment}
                    disabled={isLoading}
                    placeholder="Optional description"
                    onChange={(event) =>
                        setComment(event.target.value)
                    }
                />

            </div>

            <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-muted-foreground">

                This operation creates the DNS CNAME record only.
                Configure the corresponding tunnel ingress hostname
                and origin service separately. Protect administrative
                applications with Cloudflare Access.

            </div>

            <DialogFooter>

                <Button
                    variant="outline"
                    disabled={isLoading}
                    onClick={() => onOpenChange(false)}
                >

                    Cancel

                </Button>

                <Button
                    disabled={
                        isLoading
                        || !selectedTunnel
                        || !hostname.trim()
                    }
                    onClick={handleCreate}
                >

                    {isLoading
                        ? <Loader2 className="size-4 animate-spin" />
                        : <Network className="size-4" />
                    }

                    Create Tunnel DNS

                </Button>

            </DialogFooter>

        </div>

    );
}

export function CreateTunnelDnsModal(
    props: CreateTunnelDnsModalProps
) {

    return (

        <Dialog
            open={props.open}
            onOpenChange={props.onOpenChange}
        >

            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[550px]">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">

                        <Network className="size-5 text-orange-500" />

                        Connect Domain to Tunnel

                    </DialogTitle>

                    <DialogDescription>

                        Create a proxied CNAME record for a Cloudflare tunnel.

                    </DialogDescription>

                </DialogHeader>

                {props.open && (

                    <TunnelDnsForm
                        key={`${props.accountId}:${props.zoneId}`}
                        {...props}
                    />

                )}

            </DialogContent>

        </Dialog>

    );
}