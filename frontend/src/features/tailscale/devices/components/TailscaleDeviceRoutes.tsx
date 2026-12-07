import { useEffect, useState } from "react";

import { Route, Router, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    useGetTailscaleDeviceRoutesQuery,
    useUpdateTailscaleDeviceRoutesMutation,
} from "../api/tailscaleDeviceApi";

import type { TailscaleDeviceArgs }
    from "../types/tailscaleDevice.types";

const EXIT_ROUTES = [
    "0.0.0.0/0",
    "::/0",
];

interface Props extends TailscaleDeviceArgs {
    mode: "subnet" | "exit";
}

export default function TailscaleDeviceRoutes({
    accountId,
    deviceId,
    mode,
}: Props) {

    const args = { accountId, deviceId };

    const {
        currentData: routes,
        isLoading,
        isError,
        isFetching,
        refetch,
    } = useGetTailscaleDeviceRoutesQuery(args);

    const [selected, setSelected] =
        useState<string[]>([]);

    const [updateRoutes, { isLoading: saving }] =
        useUpdateTailscaleDeviceRoutesMutation();

    useEffect(() => {

        if (routes) {
            setSelected(routes.enabledRoutes);
        }

    }, [routes]);

    const toggle = (route: string) => {

        setSelected(previous =>
            previous.includes(route)
                ? previous.filter(value => value !== route)
                : [...previous, route]
        );
    };

    const save = async () => {

        if (!window.confirm(
            "Apply the updated approved route configuration?"
        )) return;

        try {

            const result = await updateRoutes({
                ...args,
                routes: selected,
            }).unwrap();

            setSelected(result.enabledRoutes);

            toast.success("Routes updated");

        } catch {

            toast.error("Unable to update routes");
        }
    };

    if (isLoading) {
        return <p className="p-6">Loading routes...</p>;
    }

    if (isError || !routes) {

        return (
            <div className="rounded-lg border p-6">

                Unable to load routes. Check OAuth route permissions.

                <Button
                    className="ml-3"
                    variant="outline"
                    onClick={refetch}
                >
                    Retry
                </Button>

            </div>
        );
    }

    const allRoutes = Array.from(
        new Set([
            ...routes.advertisedRoutes,
            ...routes.enabledRoutes,
        ])
    );

    const visibleRoutes = allRoutes.filter(route =>
        mode === "exit"
            ? EXIT_ROUTES.includes(route)
            : !EXIT_ROUTES.includes(route)
    );

    const changed =
        JSON.stringify([...selected].sort()) !==
        JSON.stringify([...routes.enabledRoutes].sort());

    return (
        <Card>

            <CardHeader className="flex flex-row items-center justify-between">

                <CardTitle className="flex items-center gap-2">

                    {mode === "exit"
                        ? <Router className="size-5" />
                        : <Route className="size-5" />}

                    {mode === "exit"
                        ? "Exit Node Routes"
                        : "Subnet Routes"}

                </CardTitle>

                <Button
                    variant="outline"
                    size="icon"
                    disabled={saving || isFetching}
                    onClick={refetch}
                >
                    <RefreshCw className="size-4" />
                </Button>

            </CardHeader>

            <CardContent className="space-y-4">

                {visibleRoutes.length === 0 ? (

                    <div className="rounded-lg border border-dashed p-6 text-center">

                        <p>No advertised routes available.</p>

                        <p className="mt-2 text-sm text-muted-foreground">
                            Routes must first be advertised by
                            the Tailscale client on the machine.
                        </p>

                    </div>

                ) : visibleRoutes.map(route => (

                    <div
                        key={route}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
                    >

                        <div>

                            <p className="font-mono font-medium">
                                {route}
                            </p>

                            <div className="mt-2 flex gap-2">

                                <Badge variant="outline">
                                    {routes.advertisedRoutes.includes(route)
                                        ? "Advertised"
                                        : "Not Advertised"}
                                </Badge>

                                <Badge variant="secondary">
                                    {routes.enabledRoutes.includes(route)
                                        ? "Approved"
                                        : "Not Approved"}
                                </Badge>

                            </div>

                        </div>

                        <label className="flex items-center gap-2 text-sm">

                            <input
                                type="checkbox"
                                checked={selected.includes(route)}
                                disabled={
                                    saving ||
                                    isFetching ||
                                    (
                                        !routes.advertisedRoutes.includes(route) &&
                                        !selected.includes(route)
                                    )
                                }
                                onChange={() => toggle(route)}
                            />

                            Approve

                        </label>

                    </div>

                ))}

                <div className="flex justify-end gap-2">

                    <Button
                        variant="outline"
                        disabled={!changed || saving}
                        onClick={() =>
                            setSelected(routes.enabledRoutes)
                        }
                    >
                        Reset
                    </Button>

                    <Button
                        disabled={!changed || saving || isFetching}
                        onClick={save}
                    >
                        {saving ? "Saving..." : "Save Routes"}
                    </Button>

                </div>

            </CardContent>

        </Card>
    );
}