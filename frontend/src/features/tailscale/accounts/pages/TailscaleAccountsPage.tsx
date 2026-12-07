import { useState } from "react";

import {
    Network,
    Monitor,
    ShieldCheck,
    Plus,
    Search,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import { useGetTailscaleAccountsQuery }
    from "../api/tailscaleAccountApi";

import TailscaleAccountCard
    from "../components/TailscaleAccountCard";

import TailscaleAccountFormModal
    from "../components/TailscaleAccountFormModal";

import SyncTailscaleAccountsButton
    from "../components/SyncTailscaleAccountsButton";

export default function TailscaleAccountsPage() {

    const [modalOpen, setModalOpen] = useState(false);

    const [search, setSearch] = useState("");

    const {
        data: accounts = [],
        isLoading,
        isError,
        refetch,
    } = useGetTailscaleAccountsQuery();

    const filteredAccounts = accounts.filter(account =>

        `${account.accountName} ${account.tailnet}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const deviceCount = accounts.reduce(
        (total, account) => total + account.deviceCount,
        0
    );

    const verifiedCount = accounts.filter(
        account => account.credentialsVerified
    ).length;

    return (

        <div className="space-y-6">

            <AppPageHeader
                title="Tailscale Accounts"
                subtitle="Manage registered Tailnets and credentials"
                actions={

                    <div className="flex flex-wrap gap-2">

                        <SyncTailscaleAccountsButton />

                        <Button onClick={() => setModalOpen(true)}>

                            <Plus className="size-4" />

                            Add Account

                        </Button>

                    </div>
                }
            />

            <div className="grid gap-4 sm:grid-cols-3">

                {[
                    {
                        title: "Total Tailnets",
                        value: accounts.length,
                        icon: Network,
                    },
                    {
                        title: "Registered Devices",
                        value: deviceCount,
                        icon: Monitor,
                    },
                    {
                        title: "Verified Accounts",
                        value: verifiedCount,
                        icon: ShieldCheck,
                    },
                ].map(stat => (

                    <Card key={stat.title}>

                        <CardContent className="flex items-center
                            justify-between p-5">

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

            <div className="relative max-w-sm">

                <Search className="absolute left-3 top-3 size-4
                    text-muted-foreground" />

                <Input
                    className="pl-9"
                    placeholder="Search Tailnets..."
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                />

            </div>

            {isLoading ? (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {[1, 2, 3].map(id => (

                        <Skeleton key={id} className="h-72 rounded-xl" />

                    ))}

                </div>

            ) : isError ? (

                <div className="rounded-lg border p-10 text-center">

                    <p>Unable to load Tailscale accounts.</p>

                    <Button
                        variant="outline"
                        className="mt-4"
                        onClick={refetch}
                    >
                        Retry
                    </Button>

                </div>

            ) : filteredAccounts.length === 0 ? (

                <div className="rounded-lg border border-dashed
                    p-12 text-center">

                    <Network className="mx-auto mb-4 size-10
                        text-muted-foreground" />

                    <h3 className="font-semibold">

                        No Tailscale accounts found

                    </h3>

                    <Button
                        className="mt-4"
                        onClick={() => setModalOpen(true)}
                    >

                        Add Account

                    </Button>

                </div>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filteredAccounts.map(account => (

                        <TailscaleAccountCard
                            key={account.id}
                            account={account}
                        />

                    ))}

                </div>
            )}

            <TailscaleAccountFormModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                onSuccess={() => refetch()}
            />

        </div>
    );
}