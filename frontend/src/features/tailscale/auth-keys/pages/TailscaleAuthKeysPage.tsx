import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
    KeyRound,
    ShieldCheck,
    Clock,
    ShieldX,
    Plus,
    Search,
    RefreshCw,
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

import { useGetTailscaleAuthKeysQuery }
    from "../api/tailscaleAuthKeyApi";

import AuthKeyCard from "../components/AuthKeyCard";
import CreateAuthKeyModal from "../components/CreateAuthKeyModal";
import RevokeAuthKeyModal from "../components/RevokeAuthKeyModal";
import SyncAuthKeysButton from "../components/SyncAuthKeysButton";

import type { TailscaleAuthKey }
    from "../types/authKey.types";

export default function TailscaleAuthKeysPage() {

    const [params, setParams] = useSearchParams();

    const accountFilter =
        params.get("accountId") ?? "all";

    const [search, setSearch] = useState("");

    const [status, setStatus] = useState("all");

    const [createOpen, setCreateOpen] = useState(false);

    const [revokeKey, setRevokeKey] =
        useState<TailscaleAuthKey | null>(null);

    const { data: accounts = [] } =
        useGetTailscaleAccountsQuery();

    const {
        data: keys = [],
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetTailscaleAuthKeysQuery();

    const selectedAccount = accounts.find(
        account => String(account.id) === accountFilter
    );

    const accountNames = new Map(
        accounts.map(account => [
            account.id,
            account.accountName,
        ])
    );

    const filteredKeys = keys.filter(key => {

        const matchesAccount =
            accountFilter === "all" ||
            String(key.accountId) === accountFilter;

        const matchesStatus =
            status === "all" ||
            key.status === status;

        const searchable = [
            key.keyId,
            key.description,
            ...(key.tags ?? []),
            accountNames.get(key.accountId),
        ].join(" ").toLowerCase();

        return matchesAccount &&
            matchesStatus &&
            searchable.includes(search.toLowerCase());
    });

    const stats = [
        {
            title: "Total Keys",
            value: keys.length,
            icon: KeyRound,
        },
        {
            title: "Available",
            value: keys.filter(
                key => key.status === "AVAILABLE"
            ).length,
            icon: ShieldCheck,
        },
        {
            title: "Expired",
            value: keys.filter(
                key => key.status === "EXPIRED"
            ).length,
            icon: Clock,
        },
        {
            title: "Revoked",
            value: keys.filter(
                key => key.status === "REVOKED"
            ).length,
            icon: ShieldX,
        },
    ];

    return (
        <div className="space-y-6">

            <AppPageHeader
                title="Tailscale Auth Keys"
                subtitle="Generate and manage device authentication keys"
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

                        {selectedAccount && (
                            <SyncAuthKeysButton
                                accountId={selectedAccount.id}
                                label="Sync Selected"
                            />
                        )}

                        <SyncAuthKeysButton />

                        <Button
                            disabled={accounts.length === 0}
                            onClick={() => setCreateOpen(true)}
                        >
                            <Plus className="size-4" />
                            Generate Key
                        </Button>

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
                        placeholder="Search keys, descriptions, tags..."
                        value={search}
                        onChange={event =>
                            setSearch(event.target.value)
                        }
                    />

                </div>

                <Select
                    value={accountFilter}
                    onValueChange={value => {

                        const next = new URLSearchParams(params);

                        if (value === "all") {

                            next.delete("accountId");

                        } else {

                            next.set("accountId", value);
                        }

                        setParams(next);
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

                        <SelectItem value="AVAILABLE">
                            Available
                        </SelectItem>

                        <SelectItem value="EXPIRED">
                            Expired
                        </SelectItem>

                        <SelectItem value="REVOKED">
                            Revoked
                        </SelectItem>

                        <SelectItem value="NOT_LISTED">
                            Not Listed
                        </SelectItem>

                    </SelectContent>
                </Select>

            </div>

            {isLoading ? (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {[1, 2, 3].map(id => (
                        <Skeleton
                            key={id}
                            className="h-64 rounded-xl"
                        />
                    ))}

                </div>

            ) : isError ? (

                <div className="rounded-lg border p-10 text-center">

                    Unable to load auth keys.

                    <Button
                        variant="outline"
                        className="ml-3"
                        onClick={refetch}
                    >
                        Retry
                    </Button>

                </div>

            ) : filteredKeys.length === 0 ? (

                <div className="rounded-lg border border-dashed p-12 text-center">

                    <KeyRound className="mx-auto mb-4 size-10 text-muted-foreground" />

                    <h3 className="font-semibold">
                        No Auth Keys Found
                    </h3>

                    <p className="mt-2 text-sm text-muted-foreground">
                        Generate a new auth key or synchronize existing keys.
                    </p>

                    <div className="mt-4 flex justify-center gap-2">

                        <SyncAuthKeysButton />

                        <Button
                            disabled={accounts.length === 0}
                            onClick={() => setCreateOpen(true)}
                        >
                            Generate Key
                        </Button>

                    </div>

                </div>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filteredKeys.map(key => (

                        <AuthKeyCard
                            key={key.id}
                            authKey={key}
                            accountName={accountNames.get(key.accountId)}
                            onRevoke={setRevokeKey}
                        />

                    ))}

                </div>

            )}

            <CreateAuthKeyModal
                open={createOpen}
                accountId={selectedAccount?.id}
                onClose={() => setCreateOpen(false)}
            />

            <RevokeAuthKeyModal
                authKey={revokeKey}
                onClose={() => setRevokeKey(null)}
            />

        </div>
    );
}