import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
    Monitor,
    ShieldCheck,
    ShieldAlert,
    Search,
    RefreshCw,
    Network,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import { useGetTailscaleAccountsQuery }
    from "../../accounts";

import { useGetTailscaleDevicesQuery }
    from "../api/tailscaleDeviceApi";

import TailscaleDeviceCard
    from "../components/TailscaleDeviceCard";

import SyncTailscaleDevicesButton
    from "../components/SyncTailscaleDevicesButton";

export default function TailscaleDevicesPage() {

    const [searchParams, setSearchParams] =
        useSearchParams();

    const accountId =
        searchParams.get("accountId") ?? "all";

    const [search, setSearch] = useState("");

    const [status, setStatus] = useState("all");

    const { data: accounts = [] } =
        useGetTailscaleAccountsQuery();

    const {
        data: devices = [],
        isLoading,
        isError,
        isFetching,
        refetch,
    } = useGetTailscaleDevicesQuery();

    const accountNames = new Map(
        accounts.map(account => [
            account.id,
            account.accountName,
        ])
    );

    const filteredDevices = devices.filter(device => {

        const matchesAccount =
            accountId === "all" ||
            String(device.accountId) === accountId;

        const matchesStatus =
            status === "all" ||
            (status === "authorized" &&
                device.authorized === true) ||
            (status === "unauthorized" &&
                device.authorized === false);

        const searchable = [
            device.hostname,
            device.name,
            device.ipv4,
            device.ipv6,
            device.os,
            device.user,
            ...(device.tags ?? []),
        ].join(" ").toLowerCase();

        return matchesAccount &&
            matchesStatus &&
            searchable.includes(search.toLowerCase());
    });

    const stats = [
        {
            title: "Total Devices",
            value: devices.length,
            icon: Monitor,
        },
        {
            title: "Authorized",
            value: devices.filter(
                device => device.authorized === true
            ).length,
            icon: ShieldCheck,
        },
        {
            title: "Unauthorized",
            value: devices.filter(
                device => device.authorized === false
            ).length,
            icon: ShieldAlert,
        },
        {
            title: "Tailnets",
            value: new Set(
                devices.map(device => device.accountId)
            ).size,
            icon: Network,
        },
    ];

    return (
        <div className="space-y-6">

            <AppPageHeader
                title="Tailscale Devices"
                subtitle="Manage devices across all registered Tailnets"
                actions={
                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            disabled={isFetching}
                            onClick={refetch}
                        >
                            <RefreshCw
                                className={`size-4 ${isFetching ? "animate-spin" : ""}`}
                            />
                            Refresh
                        </Button>

                        {accountId !== "all" && (
                            <SyncTailscaleDevicesButton
                                accountId={Number(accountId)}
                                label="Sync Selected"
                            />
                        )}

                        <SyncTailscaleDevicesButton />

                    </div>
                }
            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                {stats.map(stat => (
                    <Card key={stat.title}>
                        <CardContent className="flex items-center justify-between p-5">

                            <div>
                                <p className="text-sm text-muted-foreground">
                                    {stat.title}
                                </p>

                                <p className="mt-2 text-3xl font-bold">
                                    {stat.value}
                                </p>
                            </div>

                            <stat.icon className="size-8 text-muted-foreground" />

                        </CardContent>
                    </Card>
                ))}

            </div>

            <div className="flex flex-wrap gap-3">

                <div className="relative min-w-60 flex-1">

                    <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />

                    <Input
                        className="pl-9"
                        placeholder="Search hostname, IP, OS, tags..."
                        value={search}
                        onChange={event =>
                            setSearch(event.target.value)
                        }
                    />

                </div>

                <Select
                    value={accountId}
                    onValueChange={value => {

                        const params = new URLSearchParams(
                            searchParams
                        );

                        if (value === "all") {
                            params.delete("accountId");
                        } else {
                            params.set("accountId", value);
                        }

                        setSearchParams(params);
                    }}
                >
                    <SelectTrigger className="w-52">
                        <SelectValue />
                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">
                            All Accounts
                        </SelectItem>

                        {accounts.map(account => (
                            <SelectItem
                                key={account.id}
                                value={String(account.id)}
                            >
                                {account.accountName}
                            </SelectItem>
                        ))}

                    </SelectContent>
                </Select>

                <Select
                    value={status}
                    onValueChange={setStatus}
                >
                    <SelectTrigger className="w-44">
                        <SelectValue />
                    </SelectTrigger>

                    <SelectContent>
                        <SelectItem value="all">
                            All Status
                        </SelectItem>
                        <SelectItem value="authorized">
                            Authorized
                        </SelectItem>
                        <SelectItem value="unauthorized">
                            Unauthorized
                        </SelectItem>
                    </SelectContent>
                </Select>

            </div>

            {isLoading ? (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {[1, 2, 3].map(id => (
                        <Skeleton
                            key={id}
                            className="h-80 rounded-xl"
                        />
                    ))}

                </div>

            ) : isError ? (

                <div className="rounded-lg border p-10 text-center">
                    Unable to load devices.

                    <Button
                        variant="outline"
                        className="ml-3"
                        onClick={refetch}
                    >
                        Retry
                    </Button>
                </div>

            ) : filteredDevices.length === 0 ? (

                <div className="rounded-lg border border-dashed p-12 text-center">

                    <Monitor className="mx-auto mb-4 size-10 text-muted-foreground" />

                    <h3 className="font-semibold">
                        No Devices Found
                    </h3>

                    <p className="mb-4 mt-2 text-sm text-muted-foreground">
                        Synchronize your registered Tailnets or adjust the filters.
                    </p>

                    <SyncTailscaleDevicesButton />

                </div>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filteredDevices.map(device => (
                        <TailscaleDeviceCard
                            key={device.id}
                            device={device}
                            accountName={accountNames.get(device.accountId)}
                        />
                    ))}

                </div>

            )}

        </div>
    );
}