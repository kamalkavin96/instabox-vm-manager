import { useState } from "react";

import { useSearchParams } from "react-router-dom";

import {

    Globe,
    Search,
    Plus,
    RefreshCw,
    Loader2,

} from "lucide-react";

import { toast } from "sonner";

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
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,

} from "@/components/ui/select";

import {
    useGetCloudflareAccountsQuery,
} from "../../accounts/api/cloudflareAccountApi";

import {

    useGetCloudflareDomainsQuery,
    useGetCloudflareDomainsByAccountQuery,
    useSyncCloudflareDomainsMutation,

} from "../api/cloudflareDomainApi";

import { DomainCard } from "../components/DomainCard";
import { DomainStats } from "../components/DomainStats";
import { DomainSearchModal } from "../components/DomainSearchModal";
import { SyncDomainsButton } from "../components/SyncDomainsButton";

import {
    isExpiringSoon,
} from "../utils/domain.utils";

export default function CloudflareDomainsPage() {

    const [searchParams, setSearchParams] =
        useSearchParams();

    const accountId =
        searchParams.get("accountId") ?? "all";

    const [search, setSearch] = useState("");

    const [status, setStatus] = useState("all");

    const [renewal, setRenewal] = useState("all");

    const [searchOpen, setSearchOpen] = useState(false);

    const [syncingAll, setSyncingAll] = useState(false);

    const accountsQuery =
        useGetCloudflareAccountsQuery();

    const accounts = accountsQuery.currentData ?? [];

    const allQuery =
        useGetCloudflareDomainsQuery(undefined, {

            skip: accountId !== "all",

        });

    const accountQuery =
        useGetCloudflareDomainsByAccountQuery(accountId, {

            skip: accountId === "all",

        });

    const activeQuery =
        accountId === "all" ? allQuery : accountQuery;

    const domains = activeQuery.currentData ?? [];

    const [syncDomains] =
        useSyncCloudflareDomainsMutation();

    const filteredDomains = domains.filter(domain => {

        const keyword = search.trim().toLowerCase();

        const accountName = accounts.find(
            account => account.accountId === domain.accountId
        )?.name ?? "";

        const matchesSearch =

            domain.domainName.toLowerCase().includes(keyword)

            || accountName.toLowerCase().includes(keyword);

        const matchesStatus =

            status === "all"

            || (
                status === "expiring"
                    ? isExpiringSoon(domain)
                    : domain.status === status
            );

        const matchesRenewal =

            renewal === "all"

            || (
                renewal === "enabled"
                    ? domain.autoRenew === true
                    : domain.autoRenew === false
            );

        return matchesSearch
            && matchesStatus
            && matchesRenewal;

    });

    const syncAll = async () => {

        setSyncingAll(true);

        let successful = 0;
        let failed = 0;

        try {

            for (const account of accounts) {

                try {

                    await syncDomains(
                        account.accountId
                    ).unwrap();

                    successful++;

                } catch {

                    failed++;
                }
            }

            if (failed) {

                toast.warning(
                    `${successful} accounts synced, ${failed} failed`
                );

            } else {

                toast.success(
                    `${successful} accounts synchronized`
                );
            }

        } finally {

            setSyncingAll(false);
        }
    };

    return (

        <div className="space-y-6">

            <AppPageHeader
                title="Cloudflare Domains"
                subtitle="Manage registered domains, expiration and renewal"
                actions={

                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            disabled={activeQuery.isFetching}
                            onClick={() => activeQuery.refetch()}
                        >

                            <RefreshCw className="size-4" />

                            Refresh

                        </Button>

                        {accountId !== "all" ? (

                            <SyncDomainsButton accountId={accountId} className=""/>

                        ) : (

                            <Button
                                variant="outline"
                                disabled={
                                    syncingAll || accounts.length === 0
                                }
                                onClick={syncAll}
                            >

                                {syncingAll
                                    ? <Loader2 className="size-4 animate-spin" />
                                    : <RefreshCw className="size-4" />
                                }

                                Sync All Accounts

                            </Button>

                        )}

                        <Button
                            disabled={

                                accountId === "all"

                                || !accounts.some(
                                    account =>
                                        account.accountId === accountId
                                )

                            }
                            onClick={() => setSearchOpen(true)}
                        >

                            <Plus className="size-4" />

                            Register Domain

                        </Button>

                    </div>

                }
            />

            <DomainStats domains={domains} />

            <div className="flex flex-wrap gap-3">

                <Select
                    value={accountId}
                    onValueChange={value => {

                        setSearchOpen(false);

                        setSearchParams(
                            value === "all"
                                ? {}
                                : { accountId: value }
                        );
                    }}
                >

                    <SelectTrigger className="w-[220px]">

                        <SelectValue />

                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">

                            All Accounts

                        </SelectItem>

                        {accounts.map(account => (

                            <SelectItem
                                key={account.accountId}
                                value={account.accountId}
                            >

                                {account.name}

                            </SelectItem>

                        ))}

                    </SelectContent>

                </Select>

                <div className="relative min-w-[200px] flex-1">

                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                        className="pl-9"
                        placeholder="Search domains..."
                        value={search}
                        onChange={event =>
                            setSearch(event.target.value)
                        }
                    />

                </div>

                <Select
                    value={status}
                    onValueChange={setStatus}
                >

                    <SelectTrigger className="w-[180px]">

                        <SelectValue />

                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">All Status</SelectItem>

                        <SelectItem value="active">Active</SelectItem>

                        <SelectItem value="expiring">Expiring Soon</SelectItem>

                        <SelectItem value="expired">Expired</SelectItem>

                        <SelectItem value="registration_pending">Pending Registration</SelectItem>

                        <SelectItem value="transfer_pending">Pending Transfer</SelectItem>

                        <SelectItem value="suspended">Suspended</SelectItem>

                    </SelectContent>

                </Select>

                <Select
                    value={renewal}
                    onValueChange={setRenewal}
                >

                    <SelectTrigger className="w-[180px]">

                        <SelectValue />

                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">All Renewals</SelectItem>

                        <SelectItem value="enabled">Auto Renew On</SelectItem>

                        <SelectItem value="disabled">Auto Renew Off</SelectItem>

                    </SelectContent>

                </Select>

            </div>

            {accountsQuery.isError && (

                <p className="text-sm text-destructive">

                    Unable to load Cloudflare accounts.

                </p>

            )}

            {accountId === "all" && (

                <p className="text-xs text-muted-foreground">

                    Select an account to search and register a domain.

                </p>

            )}

            {activeQuery.isFetching && !activeQuery.currentData ? (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {Array.from({ length: 6 }, (_, index) => (

                        <Skeleton key={index} className="h-72" />

                    ))}

                </div>

            ) : activeQuery.isError ? (

                <Card>

                    <CardContent className="space-y-4 py-8 text-center">

                        <p>Unable to load domains.</p>

                        <Button
                            variant="outline"
                            onClick={() => activeQuery.refetch()}
                        >

                            Retry

                        </Button>

                    </CardContent>

                </Card>

            ) : filteredDomains.length === 0 ? (

                <Card>

                    <CardContent className="flex flex-col items-center py-12">

                        <Globe className="size-12 text-muted-foreground" />

                        <h3 className="mt-4 font-semibold">

                            No Domains Found

                        </h3>

                        <p className="mt-2 text-sm text-muted-foreground">

                            Synchronize your account or search for a new domain.

                        </p>

                    </CardContent>

                </Card>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">

                    {filteredDomains.map(domain => (

                        <DomainCard
                            key={`${domain.accountId}:${domain.domainName}`}
                            domain={domain}
                            accountName={accounts.find(

                                account =>
                                    account.accountId === domain.accountId

                            )?.name}
                        />

                    ))}

                </div>

            )}

            {searchOpen && accountId !== "all" && (

                <DomainSearchModal
                    accountId={accountId}
                    open={searchOpen}
                    onOpenChange={setSearchOpen}
                />

            )}

        </div>

    );
}