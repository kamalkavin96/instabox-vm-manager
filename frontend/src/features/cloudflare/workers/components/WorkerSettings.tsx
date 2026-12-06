import { useState } from "react";

import {
    Settings,
    Save,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    useGetCloudflareWorkerSettingsQuery,
    useGetCloudflareWorkerScriptSettingsQuery,
    useUpdateCloudflareWorkerSettingsMutation,
} from "../api/cloudflareWorkerApi";

import type {
    WorkerIdentifier,
    JsonObject,
} from "../types/worker.types";

import {
    todayUtc,
    parseTags,
    getErrorMessage,
} from "../utils/worker.utils";

import { WorkerJsonPanel } from "./WorkerJsonPanel";

export function WorkerSettings(args: WorkerIdentifier) {

    const settings = useGetCloudflareWorkerSettingsQuery(args);

    const scriptSettings =
        useGetCloudflareWorkerScriptSettingsQuery(args);

    const [updateSettings, { isLoading }] =
        useUpdateCloudflareWorkerSettingsMutation();

    const [date, setDate] = useState<string | null>(null);

    const [flags, setFlags] = useState<string | null>(null);

    const compatibilityDate =
        date ??
        (
            typeof settings.data?.compatibility_date === "string"
                ? settings.data.compatibility_date
                : ""
        );

    const compatibilityFlags =
        flags ??
        (
            Array.isArray(settings.data?.compatibility_flags)
                ? settings.data.compatibility_flags.join(", ")
                : ""
        );

    const dirty = date !== null || flags !== null;

    const handleSave = async () => {

        const body: JsonObject = {};

        if (date !== null) {

            if (!date || date > todayUtc()) {
                toast.error("Invalid compatibility date");
                return;
            }

            body.compatibility_date = date;
        }

        if (flags !== null) {
            body.compatibility_flags = parseTags(flags);
        }

        if (!Object.keys(body).length) return;

        try {
            await updateSettings({
                ...args,
                body,
            }).unwrap();

            setDate(null);
            setFlags(null);

            toast.success("Worker settings updated");

        } catch (error) {
            toast.error(
                getErrorMessage(error, "Failed to update settings")
            );
        }
    };

    return (
        <div className="space-y-4">

            <Card>

                <CardHeader>

                    <CardTitle className="flex items-center gap-2">
                        <Settings className="size-5" />
                        Compatibility Settings
                    </CardTitle>

                </CardHeader>

                <CardContent className="space-y-4">

                    {settings.isError && (
                        <p className="text-sm text-destructive">
                            Unable to load Worker settings.
                        </p>
                    )}

                    <div className="grid gap-4 md:grid-cols-2">

                        <div className="space-y-2">

                            <Label>Compatibility Date</Label>

                            <Input
                                type="date"
                                max={todayUtc()}
                                value={compatibilityDate}
                                disabled={settings.isFetching || isLoading}
                                onChange={(event) =>
                                    setDate(event.target.value)
                                }
                            />

                        </div>

                        <div className="space-y-2">

                            <Label>Compatibility Flags</Label>

                            <Input
                                value={compatibilityFlags}
                                placeholder="nodejs_compat"
                                disabled={settings.isFetching || isLoading}
                                onChange={(event) =>
                                    setFlags(event.target.value)
                                }
                            />

                        </div>

                    </div>

                    <div className="flex justify-end gap-2">

                        <Button
                            variant="outline"
                            disabled={!dirty || isLoading}
                            onClick={() => {
                                setDate(null);
                                setFlags(null);
                            }}
                        >
                            Reset
                        </Button>

                        <Button
                            disabled={
                                !dirty ||
                                isLoading ||
                                settings.isFetching ||
                                settings.isError
                            }
                            onClick={handleSave}
                        >
                            {isLoading
                                ? <Loader2 className="size-4 animate-spin" />
                                : <Save className="size-4" />
                            }

                            Save Settings
                        </Button>

                    </div>

                </CardContent>

            </Card>

            <WorkerJsonPanel
                title="Worker Settings"
                data={settings.data}
                loading={settings.isFetching}
                error={settings.isError}
                onRefresh={() => settings.refetch()}
            />

            <WorkerJsonPanel
                title="Script Settings"
                data={scriptSettings.data}
                loading={scriptSettings.isFetching}
                error={scriptSettings.isError}
                onRefresh={() => scriptSettings.refetch()}
            />

        </div>
    );
}