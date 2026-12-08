import { useState } from "react";

import {
    Plus,
    Trash2,
    Save,
    RefreshCw,
    Loader2,
    Globe,
    AlertTriangle,
    ArrowUp,
    ArrowDown,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    useGetCloudflareTunnelConfigurationQuery,
    useUpdateCloudflareTunnelConfigurationMutation,
    useResetCloudflareTunnelConfigurationMutation,
} from "../api/cloudflareTunnelApi";

import type {
    TunnelIdentifier,
    TunnelConfig,
    TunnelIngress,
} from "../types/tunnel.types";

import {
    getErrorMessage,
} from "../utils/tunnel.utils";

interface EditableIngress extends TunnelIngress {
    rowId: string;
}

interface ConfigurationPanelProps
    extends TunnelIdentifier {

    readOnly?: boolean;
}

const createRow = (
    ingress: TunnelIngress
): EditableIngress => ({

    ...ingress,
    rowId: crypto.randomUUID(),

});

export function TunnelConfigurationPanel({
    accountId,
    tunnelId,
    readOnly = false,
}: ConfigurationPanelProps) {

    const params = { accountId, tunnelId };

    const configuration =
        useGetCloudflareTunnelConfigurationQuery(params);

    const [
        updateConfiguration,
        { isLoading: saving },
    ] = useUpdateCloudflareTunnelConfigurationMutation();

    const [
        resetConfiguration,
        { isLoading: resetting },
    ] = useResetCloudflareTunnelConfigurationMutation();

    const [draft, setDraft] =
        useState<EditableIngress[] | null>(null);

    const [baseConfig, setBaseConfig] =
        useState<TunnelConfig | null>(null);

    const currentConfig = configuration.data?.config;

    const currentIngress = currentConfig?.ingress ?? [];

    const rows: EditableIngress[] = draft
        ?? currentIngress.map((rule, index) => ({
            ...rule,
            rowId: `existing-${index}`,
        }));

    const busy = saving || resetting;

    const unsupportedFields = currentConfig
        ? Object.keys(currentConfig).filter(
            (key) => !["ingress", "originRequest"].includes(key)
        )
        : [];

    const unsupportedIngressFields = currentIngress.some(
        (rule) => Object.keys(rule).some(
            (key) => ![
                "hostname",
                "path",
                "service",
                "originRequest",
            ].includes(key)
        )
    );

    const unsupported =
        unsupportedFields.length > 0 ||
        unsupportedIngressFields;

    const editingDisabled =
        readOnly ||
        busy ||
        unsupported ||
        configuration.isFetching ||
        !currentConfig;

    const beginEdit = (
        nextRows: EditableIngress[]
    ) => {

        if (!draft) {
            setBaseConfig(
                currentConfig
                    ? structuredClone(currentConfig)
                    : null
            );
        }

        setDraft(nextRows);
    };

    const updateRow = (
        rowId: string,
        field: "hostname" | "path" | "service",
        value: string
    ) => {

        beginEdit(
            rows.map((row) =>
                row.rowId === rowId
                    ? { ...row, [field]: value }
                    : row
            )
        );
    };

    const addRule = () => {

        const newRule = createRow({

            hostname: "",
            path: "",
            service: "http://localhost:8081",

        });

        const next = [...rows];

        const last = next.at(-1);

        const hasFallback =
            last &&
            !last.hostname?.trim() &&
            !last.path?.trim();

        if (hasFallback) {

            next.splice(next.length - 1, 0, newRule);

        } else {

            next.push(newRule);

            next.push(
                createRow({
                    service: "http_status:404",
                })
            );
        }

        beginEdit(next);
    };

    const removeRule = (rowId: string) => {

        beginEdit(
            rows.filter((row) => row.rowId !== rowId)
        );
    };

    const moveRule = (
        index: number,
        direction: -1 | 1
    ) => {

        const next = [...rows];
        const target = index + direction;

        if (target < 0 || target >= next.length) {
            return;
        }

        [next[index], next[target]] =
            [next[target], next[index]];

        beginEdit(next);
    };

    const discardChanges = () => {

        setDraft(null);
        setBaseConfig(null);
    };

    const handleSave = async () => {

        if (!draft || !baseConfig || editingDisabled) {
            return;
        }

        const ingress: TunnelIngress[] = rows.map(
            ({ rowId: _rowId, ...row }) => ({

                ...row,

                hostname: row.hostname?.trim() || undefined,
                path: row.path?.trim() || undefined,
                service: row.service.trim(),

            })
        );

        if (!ingress.length) {

            toast.error("At least one ingress rule is required");

            return;
        }

        if (ingress.some((rule) => !rule.service)) {

            toast.error("Every ingress rule requires a service");

            return;
        }

        const last = ingress[ingress.length - 1];

        if (last.hostname || last.path) {

            toast.error(
                "The last ingress rule must be a catch-all rule"
            );

            return;
        }

        const earlierCatchAll = ingress
            .slice(0, -1)
            .some((rule) => !rule.hostname && !rule.path);

        if (earlierCatchAll) {

            toast.error(
                "Only the final rule can be a catch-all rule"
            );

            return;
        }

        if (!window.confirm(
            "Save this complete tunnel configuration? "
            + "Existing traffic routing may change."
        )) {
            return;
        }

        try {

            // Detect changes made since editing started.

            const latest = await configuration
                .refetch()
                .unwrap();

            if (
                JSON.stringify(latest.config)
                !== JSON.stringify(baseConfig)
            ) {

                toast.error(
                    "Configuration changed remotely. "
                    + "Discard your draft and reload before saving."
                );

                return;
            }

            await updateConfiguration({

                ...params,

                body: {
                    config: {
                        ...baseConfig,
                        ingress,
                    },
                },

            }).unwrap();

            discardChanges();

            toast.success("Tunnel configuration updated");

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to update configuration"
                )
            );
        }
    };

    const handleReset = async () => {

        if (!window.confirm(
            "Reset the entire remote tunnel configuration? "
            + "Published applications may become unavailable."
        )) {
            return;
        }

        try {

            await resetConfiguration(params).unwrap();

            discardChanges();

            toast.success("Tunnel configuration reset");

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to reset configuration"
                )
            );
        }
    };

    if (configuration.isLoading) {

        return <Skeleton className="h-64 w-full" />;
    }

    if (configuration.isError) {

        return (
            <Card>

                <CardContent className="space-y-3 py-8 text-center">

                    <p className="text-sm text-destructive">
                        Unable to load tunnel configuration.
                    </p>

                    <Button
                        variant="outline"
                        onClick={() => configuration.refetch()}
                    >
                        Retry
                    </Button>

                </CardContent>

            </Card>
        );
    }

    return (
        <Card>

            <CardHeader>

                <div className="flex flex-wrap items-center justify-between gap-3">

                    <CardTitle className="flex items-center gap-2">

                        <Globe className="size-5" />

                        Public Hostnames & Ingress

                    </CardTitle>

                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={busy || Boolean(draft)}
                            onClick={() => configuration.refetch()}
                        >

                            <RefreshCw className="size-4" />

                            Refresh

                        </Button>

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={editingDisabled}
                            onClick={addRule}
                        >

                            <Plus className="size-4" />

                            Add Rule

                        </Button>

                    </div>

                </div>

            </CardHeader>

            <CardContent className="space-y-4">

                {readOnly && (

                    <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                        This tunnel is not confirmed as remotely managed.
                        Configuration editing is disabled.
                    </div>

                )}

                {unsupported && (

                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm">

                        Configuration contains fields not supported
                        by the current backend DTO. Editing is disabled
                        to avoid losing those settings.

                    </div>

                )}

                <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">

                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />

                    <p className="text-xs text-muted-foreground">

                        Ingress rules are evaluated in order.
                        The final rule must be a catch-all rule.
                        DNS records must be configured separately.

                    </p>

                </div>

                {rows.length === 0 && (

                    <p className="py-6 text-center text-sm text-muted-foreground">
                        No ingress rules configured.
                    </p>

                )}

                {rows.map((row, index) => {

                    const isFallback =
                        index === rows.length - 1 &&
                        !row.hostname?.trim() &&
                        !row.path?.trim();

                    return (

                        <div
                            key={row.rowId}
                            className="space-y-3 rounded-lg border p-4"
                        >

                            <div className="flex items-center justify-between">

                                <div className="flex items-center gap-2">

                                    <Badge variant="secondary">
                                        Rule {index + 1}
                                    </Badge>

                                    {isFallback && (
                                        <Badge variant="outline">
                                            Catch-all
                                        </Badge>
                                    )}

                                </div>

                                <div className="flex gap-1">

                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Move rule up"
                                        disabled={
                                            editingDisabled ||
                                            index === 0
                                        }
                                        onClick={() => moveRule(index, -1)}
                                    >
                                        <ArrowUp className="size-4" />
                                    </Button>

                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Move rule down"
                                        disabled={
                                            editingDisabled ||
                                            index === rows.length - 1
                                        }
                                        onClick={() => moveRule(index, 1)}
                                    >
                                        <ArrowDown className="size-4" />
                                    </Button>

                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Remove rule"
                                        disabled={editingDisabled}
                                        onClick={() => removeRule(row.rowId)}
                                    >

                                        <Trash2 className="size-4 text-destructive" />

                                    </Button>

                                </div>

                            </div>

                            <div className="grid gap-3 md:grid-cols-3">

                                <div className="space-y-2">

                                    <Label>Hostname</Label>

                                    <Input
                                        value={row.hostname ?? ""}
                                        placeholder="app.example.com"
                                        disabled={editingDisabled}
                                        onChange={(event) =>
                                            updateRow(
                                                row.rowId,
                                                "hostname",
                                                event.target.value
                                            )
                                        }
                                    />

                                </div>

                                <div className="space-y-2">

                                    <Label>Path (optional)</Label>

                                    <Input
                                        value={row.path ?? ""}
                                        placeholder="/api/*"
                                        disabled={editingDisabled}
                                        onChange={(event) =>
                                            updateRow(
                                                row.rowId,
                                                "path",
                                                event.target.value
                                            )
                                        }
                                    />

                                </div>

                                <div className="space-y-2">

                                    <Label>Origin Service</Label>

                                    <Input
                                        value={row.service}
                                        placeholder="http://localhost:8081"
                                        disabled={editingDisabled}
                                        onChange={(event) =>
                                            updateRow(
                                                row.rowId,
                                                "service",
                                                event.target.value
                                            )
                                        }
                                    />

                                </div>

                            </div>

                            {row.originRequest && (

                                <details className="text-xs">

                                    <summary className="cursor-pointer text-muted-foreground">
                                        Origin settings
                                    </summary>

                                    <pre className="mt-2 overflow-auto rounded bg-muted p-3">
                                        {JSON.stringify(
                                            row.originRequest,
                                            null,
                                            2
                                        )}
                                    </pre>

                                </details>

                            )}

                        </div>

                    );
                })}

                <div className="flex flex-wrap justify-between gap-3 border-t pt-4">

                    <Button
                        variant="destructive"
                        size="sm"
                        disabled={
                            editingDisabled ||
                            Boolean(draft)
                        }
                        onClick={handleReset}
                    >

                        {resetting && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        Reset Configuration

                    </Button>

                    <div className="flex gap-2">

                        <Button
                            variant="outline"
                            disabled={!draft || busy}
                            onClick={discardChanges}
                        >
                            Discard Changes
                        </Button>

                        <Button
                            disabled={!draft || editingDisabled}
                            onClick={handleSave}
                        >

                            {saving
                                ? <Loader2 className="size-4 animate-spin" />
                                : <Save className="size-4" />
                            }

                            Save Configuration

                        </Button>

                    </div>

                </div>

            </CardContent>

        </Card>
    );
}