import { useState } from "react";

import { useSearchParams } from "react-router-dom";

import {
    Globe,
    Server,
    Network,
    Search,
    RefreshCw,
    ShieldCheck,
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

import {
    useGetTailscaleAccountsQuery,
} from "../../accounts";

import {
    useGetTailscaleDnsConfigurationsQuery,
} from "../api/tailscaleDnsApi";

import DnsConfigCard from "../components/DnsConfigCard";
import SyncDnsButton from "../components/SyncDnsButton";

export default function TailscaleDnsPage() {

    const [params, setParams] = useSearchParams();

    const accountFilter =
        params.get("accountId") ?? "all";

    const [search, setSearch] = useState("");

    const {
        data: accounts = [],
        isLoading: accountsLoading,
        isError: accountsError,
    } = useGetTailscaleAccountsQuery();

    const {
        data: configs = [],
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetTailscaleDnsConfigurationsQuery();

    const configMap = new Map(
        configs.map(config => [
            config.accountId,
            config,
        ])
    );

    const filteredAccounts = accounts.filter(account => {

        const matchesAccount =
            accountFilter === "all" ||
            String(account.id) === accountFilter;

        const matchesSearch = [
            account.accountName,
            account.tailnet,
        ].join(" ").toLowerCase()
            .includes(search.toLowerCase());

        return matchesAccount && matchesSearch;
    });

    const stats = [

        {
            title: "Tailnets",
            value: accounts.length,
            icon: Globe,
        },

        {
            title: "MagicDNS Enabled",
            value: configs.filter(
                config => config.magicDnsEnabled
            ).length,
            icon: ShieldCheck,
        },

        {
            title: "Global Nameservers",
            value: configs.reduce(
                (total, config) =>
                    total + config.nameservers.length,
                0
            ),
            icon: Server,
        },

        {
            title: "Split DNS Domains",
            value: configs.reduce(
                (total, config) =>
                    total + Object.keys(config.splitDns).length,
                0
            ),
            icon: Network,
        },
    ];

    return (
        <div className="space-y-6">

            <AppPageHeader
                title="Tailscale DNS"
                subtitle="Manage MagicDNS, nameservers and split DNS"
                actions={
                    <div className="flex gap-2">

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

                        <SyncDnsButton />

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
                        placeholder="Search Tailnets..."
                        value={search}
                        onChange={event =>
                            setSearch(event.target.value)
                        }
                    />

                </div>

                <Select
                    value={accountFilter}
                    onValueChange={value => {

                        const next =
                            new URLSearchParams(params);

                        if (value === "all") {

                            next.delete("accountId");

                        } else {

                            next.set("accountId", value);
                        }

                        setParams(next);
                    }}
                >
                    <SelectTrigger className="w-56">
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

            </div>

            {isLoading || accountsLoading ? (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {[1, 2, 3].map(id => (

                        <Skeleton
                            key={id}
                            className="h-72 rounded-xl"
                        />

                    ))}

                </div>

            ) : isError || accountsError ? (

                <div className="rounded-lg border p-10 text-center">

                    Unable to load DNS configurations.

                </div>

            ) : filteredAccounts.length === 0 ? (

                <div className="rounded-lg border border-dashed p-12 text-center">

                    <Globe className="mx-auto mb-4 size-10 text-muted-foreground" />

                    <h3 className="font-semibold">
                        No Tailnets Found
                    </h3>

                    <p className="mt-2 text-sm text-muted-foreground">
                        Register a Tailscale account to manage DNS.
                    </p>

                </div>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filteredAccounts.map(account => (

                        <DnsConfigCard
                            key={account.id}
                            accountId={account.id}
                            accountName={account.accountName}
                            tailnet={account.tailnet}
                            config={configMap.get(account.id)}
                        />

                    ))}

                </div>

            )}

        </div>
    );
}