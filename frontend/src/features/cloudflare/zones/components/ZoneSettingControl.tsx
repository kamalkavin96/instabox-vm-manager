import { useState } from "react";

import {
    Loader2,
    Lock,
    RefreshCw,
    Save,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    useGetCloudflareZoneSettingQuery,
    useUpdateCloudflareZoneSettingMutation,
} from "../api/cloudflareZoneApi";

import {
    getErrorMessage,
} from "../utils/zone.utils";

import type {
    ZoneIdentifier,
    ZoneSettingDefinition,
    ZoneSettingValue,
} from "../types/zone.types";

interface ZoneSettingControlProps
    extends ZoneIdentifier {

    definition: ZoneSettingDefinition;
}

export function ZoneSettingControl({

    accountId,
    zoneId,
    definition,

}: ZoneSettingControlProps) {

    const params = {

        accountId,

        zoneId,

        settingId: definition.id,

    };

    const settingQuery =
        useGetCloudflareZoneSettingQuery(params);

    const [
        updateSetting,
        { isLoading: saving },
    ] = useUpdateCloudflareZoneSettingMutation();

    const [draft, setDraft] =
        useState<ZoneSettingValue | undefined>(undefined);

    const setting = settingQuery.currentData;

    const currentValue =
        draft !== undefined
            ? draft
            : setting?.value;

    const isDirty =
        draft !== undefined &&
        draft !== setting?.value;

    const editable =
        setting?.editable === true;

    const disabled =
        !editable ||
        saving ||
        settingQuery.isFetching;

    const handleSave = async () => {

        if (
            !editable ||
            !isDirty ||
            draft === undefined
        ) {
            return;
        }

        if (
            ["ssl", "min_tls_version", "tls_1_3", "0rtt"]
                .includes(definition.id)
            &&
            !window.confirm(
                `Update ${definition.title}? `
                + "This may affect security or client connectivity."
            )
        ) {
            return;
        }

        try {

            await updateSetting({

                ...params,

                body: {
                    value: draft,
                },

            }).unwrap();

            setDraft(undefined);

            toast.success(
                `${definition.title} updated successfully`
            );

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    `Unable to update ${definition.title}`
                )
            );
        }
    };

    const handleRefresh = () => {

        setDraft(undefined);

        settingQuery.refetch();
    };

    if (settingQuery.isLoading) {

        return (
            <Skeleton className="h-28 w-full" />
        );
    }

    if (settingQuery.isError || !setting) {

        return (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4">

                <div>

                    <p className="font-medium">
                        {definition.title}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">

                        Setting unavailable. Check API permissions,
                        zone plan and setting support.

                    </p>

                </div>

                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRefresh}
                >

                    <RefreshCw className="size-4" />

                    Retry

                </Button>

            </div>
        );
    }

    const supportedSwitchValue =
        currentValue === "on" ||
        currentValue === "off";

    const options = definition.options ?? [];

    const selectedOption = options.find(
        (option) => option.value === currentValue
    );

    return (
        <div className="space-y-4 rounded-lg border p-4">

            <div className="flex flex-wrap items-start justify-between gap-4">

                <div className="min-w-0 flex-1 space-y-2">

                    <div className="flex flex-wrap items-center gap-2">

                        <h3 className="font-medium">

                            {definition.title}

                        </h3>

                        {!editable && (

                            <Badge variant="secondary">

                                <Lock className="mr-1 size-3" />

                                Read Only

                            </Badge>

                        )}

                    </div>

                    <p className="text-sm text-muted-foreground">

                        {definition.description}

                    </p>

                    <code className="text-xs text-muted-foreground">

                        {definition.id}

                    </code>

                </div>

                <div className="flex items-center gap-3">

                    {definition.type === "switch" ? (

                        supportedSwitchValue ? (

                            <Switch
                                checked={currentValue === "on"}
                                disabled={disabled}
                                onCheckedChange={(checked) =>
                                    setDraft(
                                        checked ? "on" : "off"
                                    )
                                }
                            />

                        ) : (

                            <Badge variant="outline">

                                {String(currentValue)}

                            </Badge>

                        )

                    ) : (

                        <Select
                            value={
                                selectedOption
                                    ? String(selectedOption.value)
                                    : undefined
                            }
                            disabled={disabled}
                            onValueChange={(value) => {

                                const option = options.find(
                                    (item) =>
                                        String(item.value) === value
                                );

                                if (option) {
                                    setDraft(option.value);
                                }

                            }}
                        >

                            <SelectTrigger className="w-[220px]">

                                <SelectValue
                                    placeholder={
                                        `Current: ${String(currentValue)}`
                                    }
                                />

                            </SelectTrigger>

                            <SelectContent>

                                {options.map((option) => (

                                    <SelectItem
                                        key={String(option.value)}
                                        value={String(option.value)}
                                    >

                                        {option.label}

                                    </SelectItem>

                                ))}

                            </SelectContent>

                        </Select>

                    )}

                </div>

            </div>

            {definition.id === "development_mode"
                && typeof setting.time_remaining === "number"
                && setting.time_remaining > 0
                && (

                    <p className="text-xs text-muted-foreground">

                        Approximately {
                            Math.ceil(setting.time_remaining / 60)
                        } minutes remaining when last fetched.

                    </p>

                )}

            <div className="flex flex-wrap items-center justify-end gap-2">

                {isDirty && (

                    <Button
                        variant="ghost"
                        size="sm"
                        disabled={saving}
                        onClick={() => setDraft(undefined)}
                    >

                        Discard

                    </Button>

                )}

                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Refresh ${definition.title}`}
                    disabled={saving || settingQuery.isFetching}
                    onClick={handleRefresh}
                >

                    <RefreshCw
                        className={
                            settingQuery.isFetching
                                ? "size-4 animate-spin"
                                : "size-4"
                        }
                    />

                </Button>

                <Button
                    size="sm"
                    disabled={disabled || !isDirty}
                    onClick={handleSave}
                >

                    {saving
                        ? <Loader2 className="size-4 animate-spin" />
                        : <Save className="size-4" />
                    }

                    Save

                </Button>

            </div>

        </div>
    );
}