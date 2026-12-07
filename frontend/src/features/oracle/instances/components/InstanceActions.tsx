import { Play, Square, RotateCw, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useExecuteOracleInstanceActionMutation,
} from "../api/oracleInstanceApi";

import type {
    OracleInstance,
    InstanceAction,
} from "../types/instance.types";

import {
    getErrorMessage,
} from "../../tenancies/utils/tenancy.utils";

export default function InstanceActions({
    instance,
}: {
    instance: OracleInstance;
}) {

    const [execute, { isLoading }] =
        useExecuteOracleInstanceActionMutation({
            fixedCacheKey: `instance-action-${instance.instanceId}`,
        });

    const running = instance.lifecycleState === "RUNNING";

    const stopped = instance.lifecycleState === "STOPPED";

    async function handleAction(action: InstanceAction) {

        if (action !== "START") {

            const confirmed = window.confirm(
                `Execute ${action} on ${instance.displayName}?`,
            );

            if (!confirmed) return;
        }

        try {

            await execute({
                tenancyId: instance.tenancyId,
                instanceId: instance.instanceId,
                action,
            }).unwrap();

            toast.success("Instance action accepted");

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Instance action failed"),
            );
        }
    }

    return (
        <div className="flex flex-wrap gap-2">

            {isLoading && (
                <Loader2 className="size-4 animate-spin" />
            )}

            <Button
                size="sm"
                variant="outline"
                disabled={!stopped || isLoading}
                onClick={() => void handleAction("START")}
            >
                <Play className="size-4 text-emerald-600" />
                Start
            </Button>

            <Button
                size="sm"
                variant="outline"
                disabled={!running || isLoading}
                onClick={() => void handleAction("SOFTSTOP")}
            >
                <Square className="size-4 text-red-500" />
                Stop
            </Button>

            <Button
                size="sm"
                variant="outline"
                disabled={!running || isLoading}
                onClick={() => void handleAction("SOFTRESET")}
            >
                <RotateCw className="size-4" />
                Reboot
            </Button>

            <Button
                size="sm"
                variant="outline"
                disabled={!running || isLoading}
                onClick={() => void handleAction("STOP")}
            >
                Force Stop
            </Button>

            <Button
                size="sm"
                variant="outline"
                disabled={!running || isLoading}
                onClick={() => void handleAction("RESET")}
            >
                Force Reboot
            </Button>

        </div>
    );
}