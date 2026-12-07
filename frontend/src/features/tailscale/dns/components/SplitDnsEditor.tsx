import { useState } from "react";

import {
    Plus,
    Pencil,
    Trash2,
    Loader2,
    Network,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
} from "@/components/ui/card";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";

import {
    useUpsertTailscaleSplitDnsDomainMutation,
    useDeleteTailscaleSplitDnsDomainMutation,
} from "../api/tailscaleDnsApi";

interface Props {
    accountId: number;
    domains: Record<string, string[]>;
    disabled?: boolean;
}

export default function SplitDnsEditor({
    accountId,
    domains,
    disabled,
}: Props) {

    const [open, setOpen] = useState(false);

    const [editing, setEditing] = useState(false);

    const [domain, setDomain] = useState("");

    const [servers, setServers] = useState("");

    const [upsert, upsertState] =
        useUpsertTailscaleSplitDnsDomainMutation();

    const [remove, removeState] =
        useDeleteTailscaleSplitDnsDomainMutation();

    const loading =
        upsertState.isLoading ||
        removeState.isLoading;

    const nameservers = Array.from(
        new Set(
            servers
                .split(/[\n,]+/)
                .map(value => value.trim())
                .filter(Boolean)
        )
    );

    const valid =
        domain.trim().length > 0 &&
        !/[\s/]/.test(domain) &&
        nameservers.length > 0 &&
        nameservers.length <= 100;

    const openCreate = () => {

        setEditing(false);

        setDomain("");

        setServers("");

        setOpen(true);
    };

    const openEdit = (
        name: string,
        values: string[]
    ) => {

        setEditing(true);

        setDomain(name);

        setServers(values.join(", "));

        setOpen(true);
    };

    const save = async () => {

        if (!valid || loading || disabled) return;

        if (!editing && domains[domain.trim()]) {

            toast.warning("Domain already exists");

            return;
        }

        try {

            await upsert({

                accountId,

                domain: domain.trim(),

                body: {
                    dns: nameservers,
                },

            }).unwrap();

            toast.success("Split DNS updated");

            setOpen(false);

        } catch {

            toast.error(
                "Unable to confirm update. Synchronize before retrying."
            );
        }
    };

    const deleteDomain = async (name: string) => {

        if (
            disabled ||
            loading ||
            !window.confirm(`Remove DNS configuration for ${name}?`)
        ) return;

        try {

            await remove({

                accountId,

                domain: name,

            }).unwrap();

            toast.success("Split DNS domain removed");

        } catch {

            toast.error(
                "Unable to confirm removal. Synchronize before retrying."
            );
        }
    };

    return (
        <Card>

            <CardHeader>

                <div className="flex items-center justify-between gap-3">

                    <div>

                        <CardTitle className="flex items-center gap-2">

                            <Network className="size-5" />

                            Split DNS

                        </CardTitle>

                        <CardDescription className="mt-2">
                            Route domain-specific queries to restricted nameservers.
                        </CardDescription>

                    </div>

                    <Button
                        disabled={disabled || loading}
                        onClick={openCreate}
                    >
                        <Plus className="size-4" />

                        Add Domain

                    </Button>

                </div>

            </CardHeader>

            <CardContent className="space-y-3">

                {Object.entries(domains).length === 0 && (

                    <div className="rounded-lg border border-dashed p-8 text-center">

                        <Network className="mx-auto mb-3 size-8 text-muted-foreground" />

                        <p className="font-medium">
                            No Split DNS Configurations
                        </p>

                    </div>

                )}

                {Object.entries(domains).map(
                    ([name, values]) => (

                        <div
                            key={name}
                            className="flex items-center justify-between gap-3 rounded-lg border p-4"
                        >

                            <div className="min-w-0 flex-1">

                                <p className="break-all font-medium">
                                    {name}
                                </p>

                                <div className="mt-2 flex flex-wrap gap-1">

                                    {values.map(value => (

                                        <Badge
                                            key={value}
                                            variant="outline"
                                            className="font-mono"
                                        >
                                            {value}
                                        </Badge>

                                    ))}

                                </div>

                            </div>

                            <Button
                                variant="outline"
                                size="icon"
                                disabled={disabled || loading}
                                onClick={() =>
                                    openEdit(name, values)
                                }
                            >
                                <Pencil className="size-4" />
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                disabled={disabled || loading}
                                onClick={() =>
                                    deleteDomain(name)
                                }
                            >
                                <Trash2 className="size-4 text-destructive" />
                            </Button>

                        </div>

                    )
                )}

            </CardContent>

            <Dialog
                open={open}
                onOpenChange={value => {

                    if (!loading) setOpen(value);
                }}
            >
                <DialogContent>

                    <DialogHeader>

                        <DialogTitle>
                            {editing
                                ? "Edit Split DNS"
                                : "Add Split DNS Domain"}
                        </DialogTitle>

                    </DialogHeader>

                    <div className="space-y-4">

                        <div className="space-y-2">

                            <Label>Domain</Label>

                            <Input
                                value={domain}
                                disabled={editing || loading}
                                placeholder="internal.example.com"
                                onChange={event =>
                                    setDomain(event.target.value)
                                }
                            />

                        </div>

                        <div className="space-y-2">

                            <Label>Nameservers</Label>

                            <Input
                                value={servers}
                                disabled={loading}
                                placeholder="100.100.10.5, 100.100.10.6"
                                onChange={event =>
                                    setServers(event.target.value)
                                }
                            />

                            <p className="text-xs text-muted-foreground">
                                Enter comma-separated DNS resolver addresses.
                            </p>

                        </div>

                    </div>

                    <DialogFooter>

                        <Button
                            variant="outline"
                            disabled={loading}
                            onClick={() => setOpen(false)}
                        >
                            Cancel
                        </Button>

                        <Button
                            disabled={!valid || loading || disabled}
                            onClick={save}
                        >
                            {loading && (
                                <Loader2 className="size-4 animate-spin" />
                            )}

                            Save Configuration

                        </Button>

                    </DialogFooter>

                </DialogContent>
            </Dialog>

        </Card>
    );
}