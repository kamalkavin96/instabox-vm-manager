import { useState } from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import {
    ArrowLeft,
    Globe,
    Server,
    Network,
    RefreshCw,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from "@/components/ui/tabs";

import {
    useGetTailscaleAccountQuery,
} from "../../accounts";

import {
    useGetTailscaleDnsByAccountQuery,
    useGetTailscaleDnsDetailsQuery,
    useUpdateTailscaleNameserversMutation,
    useUpdateTailscaleSearchPathsMutation,
} from "../api/tailscaleDnsApi";

import MagicDnsCard from "../components/MagicDnsCard";
import DnsListEditor from "../components/DnsListEditor";
import SplitDnsEditor from "../components/SplitDnsEditor";
import SyncDnsButton from "../components/SyncDnsButton";

export default function TailscaleDnsDetailsPage() {

    const navigate = useNavigate();

    const params = useParams<{
        accountId: string;
    }>();

    const accountId = Number(params.accountId);

    const valid =
        Number.isSafeInteger(accountId) &&
        accountId > 0;

    const [tab, setTab] = useState("overview");

    const {
        currentData: account,
        isLoading: accountLoading,
    } = useGetTailscaleAccountQuery(accountId, {
        skip: !valid,
    });

    const {
        currentData: config,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetTailscaleDnsByAccountQuery(accountId, {
        skip: !valid,
    });

    const {
        currentData: liveDetails,
        isLoading: liveLoading,
        isError: liveError,
    } = useGetTailscaleDnsDetailsQuery(accountId, {
        skip: !valid || tab !== "live",
    });

    const [updateNameservers] =
        useUpdateTailscaleNameserversMutation();

    const [updateSearchPaths] =
        useUpdateTailscaleSearchPathsMutation();

    if (!valid) {

        return <div>Invalid Tailscale account.</div>;
    }

    if (isLoading || accountLoading) {

        return <Skeleton className="h-96 rounded-xl" />;
    }

    const notSynced =
        isError &&
        error &&
        "status" in error &&
        error.status === 404;

    return (
        <div className="space-y-6">

            <AppPageHeader
                title={account?.accountName ?? "DNS Configuration"}
                subtitle="Tailscale DNS Management"
                actions={
                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            onClick={() =>
                                navigate("/tailscale/dns")
                            }
                        >
                            <ArrowLeft className="size-4" />

                            Back

                        </Button>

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

                        <SyncDnsButton accountId={accountId} />

                    </div>
                }
            />

            {!config ? (

                <Card>

                    <CardContent className="p-12 text-center">

                        <Globe className="mx-auto mb-4 size-12 text-muted-foreground" />

                        <h3 className="font-semibold">

                            {notSynced
                                ? "DNS Not Synchronized"
                                : "Unable to Load DNS"}

                        </h3>

                        <p className="mt-2 text-sm text-muted-foreground">
                            Synchronize the Tailnet DNS configuration before editing.
                        </p>

                        <div className="mt-5">

                            <SyncDnsButton accountId={accountId} />

                        </div>

                    </CardContent>

                </Card>

            ) : (

                <>

                    <Card>

                        <CardContent className="flex flex-wrap items-center gap-4 p-6">

                            <div className="rounded-xl bg-muted p-4">

                                <Globe className="size-10" />

                            </div>

                            <div className="min-w-0 flex-1">

                                <h2 className="text-xl font-semibold">
                                    {config.tailnet}
                                </h2>

                                <div className="mt-3 flex flex-wrap gap-2">

                                    <Badge
                                        variant={
                                            config.magicDnsEnabled
                                                ? "default"
                                                : "secondary"
                                        }
                                    >
                                        MagicDNS {
                                            config.magicDnsEnabled
                                                ? "Enabled"
                                                : "Disabled"
                                        }
                                    </Badge>

                                    <Badge variant="outline">

                                        <Server className="mr-1 size-3" />

                                        {config.nameservers.length} Nameservers

                                    </Badge>

                                    <Badge variant="outline">

                                        <Network className="mr-1 size-3" />

                                        {Object.keys(config.splitDns).length} Split DNS

                                    </Badge>

                                </div>

                            </div>

                            <div className="text-sm text-muted-foreground">

                                Last synchronized

                                <p className="mt-1 font-medium">

                                    {config.syncedAt
                                        ? new Date(config.syncedAt).toLocaleString()
                                        : "Never"}

                                </p>

                            </div>

                        </CardContent>

                    </Card>

                    <Tabs
                        value={tab}
                        onValueChange={setTab}
                    >

                        <TabsList className="flex h-auto flex-wrap">

                            <TabsTrigger value="overview">
                                Overview
                            </TabsTrigger>

                            <TabsTrigger value="nameservers">
                                Nameservers
                            </TabsTrigger>

                            <TabsTrigger value="split-dns">
                                Split DNS
                            </TabsTrigger>

                            <TabsTrigger value="search">
                                Search Domains
                            </TabsTrigger>

                            <TabsTrigger value="live">
                                Live Details
                            </TabsTrigger>

                            <TabsTrigger value="raw">
                                Raw JSON
                            </TabsTrigger>

                        </TabsList>

                        <TabsContent
                            value="overview"
                            className="space-y-4"
                        >

                            <MagicDnsCard
                                accountId={accountId}
                                enabled={config.magicDnsEnabled === true}
                                disabled={isFetching}
                            />

                            <Card>

                                <CardHeader>

                                    <CardTitle>
                                        DNS Summary
                                    </CardTitle>

                                </CardHeader>

                                <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                                    <Detail
                                        label="Account ID"
                                        value={String(accountId)}
                                    />

                                    <Detail
                                        label="Tailnet"
                                        value={config.tailnet}
                                    />

                                    <Detail
                                        label="Global Nameservers"
                                        value={String(config.nameservers.length)}
                                    />

                                    <Detail
                                        label="Search Domains"
                                        value={String(config.searchPaths.length)}
                                    />

                                    <Detail
                                        label="Split DNS Domains"
                                        value={String(
                                            Object.keys(config.splitDns).length
                                        )}
                                    />

                                    <Detail
                                        label="MagicDNS"
                                        value={
                                            config.magicDnsEnabled
                                                ? "Enabled"
                                                : "Disabled"
                                        }
                                    />

                                </CardContent>

                            </Card>

                        </TabsContent>

                        <TabsContent value="nameservers">

                            <DnsListEditor
                                key={`${accountId}-nameservers`}
                                title="Global Nameservers"
                                description="DNS resolvers available across this Tailnet."
                                values={config.nameservers}
                                placeholder="1.1.1.1"
                                disabled={isFetching}
                                onSave={async values => {

                                    await updateNameservers({

                                        accountId,

                                        body: {
                                            dns: values,
                                        },

                                    }).unwrap();
                                }}
                            />

                        </TabsContent>

                        <TabsContent value="split-dns">

                            <SplitDnsEditor
                                accountId={accountId}
                                domains={config.splitDns}
                                disabled={isFetching}
                            />

                        </TabsContent>

                        <TabsContent value="search">

                            <DnsListEditor
                                key={`${accountId}-searchpaths`}
                                title="Search Domains"
                                description="Automatically append domain suffixes to unqualified hostnames."
                                values={config.searchPaths}
                                placeholder="internal.example.com"
                                disabled={isFetching}
                                onSave={async values => {

                                    await updateSearchPaths({

                                        accountId,

                                        body: {
                                            searchPaths: values,
                                        },

                                    }).unwrap();
                                }}
                            />

                        </TabsContent>

                        <TabsContent value="live">

                            {liveLoading ? (

                                <Skeleton className="h-64" />

                            ) : liveError ? (

                                <div className="rounded-lg border p-5">
                                    Unable to retrieve live DNS settings.
                                </div>

                            ) : (

                                <JsonPanel value={liveDetails} />

                            )}

                        </TabsContent>

                        <TabsContent value="raw">

                            <JsonPanel value={config} />

                        </TabsContent>

                    </Tabs>

                </>

            )}

        </div>
    );
}

function Detail({
    label,
    value,
}: {
    label: string;
    value: string;
}) {

    return (
        <div className="space-y-1">

            <p className="text-sm text-muted-foreground">
                {label}
            </p>

            <p className="break-all font-medium">
                {value}
            </p>

        </div>
    );
}

function JsonPanel({
    value,
}: {
    value: unknown;
}) {

    return (
        <pre className="max-h-[600px] overflow-auto rounded-lg border bg-muted p-4 text-xs">

            {JSON.stringify(value, null, 2)}

        </pre>
    );
}