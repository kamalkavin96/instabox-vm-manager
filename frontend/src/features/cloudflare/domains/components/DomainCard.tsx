import { useState } from "react";

import { useNavigate } from "react-router-dom";

import {

    Globe,
    Lock,
    Unlock,
    CalendarClock,
    RefreshCw,
    MoreHorizontal,
    ArrowUpRight,
    Copy,
    Trash2,

} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {

    Card,
    CardHeader,
    CardContent,
    CardFooter,

} from "@/components/ui/card";

import {

    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,

} from "@/components/ui/dropdown-menu";

import {
    useSyncCloudflareDomainMutation,
} from "../api/cloudflareDomainApi";

import type {
    CloudflareDomain,
} from "../types/domain.types";

import {

    formatDate,
    copyToClipboard,
    getErrorMessage,
    getDaysUntilExpiry,
    getDomainRoute,

} from "../utils/domain.utils";

import { DomainStatusBadge } from "./DomainStatusBadge";
import { DomainAutoRenewModal } from "./DomainAutoRenewModal";
import { DeleteLocalDomainModal } from "./DeleteLocalDomainModal";

interface Props {

    domain: CloudflareDomain;

    accountName?: string;
}

export function DomainCard({

    domain,

    accountName,

}: Props) {

    const navigate = useNavigate();

    const [action, setAction] = useState<
        "renewal" | "delete" | null
    >(null);

    const [syncDomain, { isLoading }] =
        useSyncCloudflareDomainMutation();

    const remaining =
        getDaysUntilExpiry(domain.domainExpiresAt);

    const handleSync = async () => {

        try {

            await syncDomain({

                accountId: domain.accountId,

                domainName: domain.domainName,

            }).unwrap();

            toast.success("Domain synchronized");

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Synchronization failed")
            );
        }
    };

    return (

        <>

            <Card className="gap-4 transition-shadow hover:shadow-md">

                <CardHeader>

                    <div className="flex items-start justify-between gap-3">

                        <div className="flex min-w-0 items-center gap-3">

                            <div className="rounded-lg bg-orange-500/10 p-3">

                                <Globe className="size-6 text-orange-500" />

                            </div>

                            <div className="min-w-0">

                                <h3 className="truncate font-semibold">

                                    {domain.domainName}

                                </h3>

                                <p className="truncate text-xs text-muted-foreground">

                                    {accountName ?? domain.accountId}

                                </p>

                            </div>

                        </div>

                        <DropdownMenu>

                            <DropdownMenuTrigger asChild>

                                <Button variant="ghost" size="icon">

                                    <MoreHorizontal className="size-4" />

                                </Button>

                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end">

                                <DropdownMenuItem
                                    onClick={() =>
                                        copyToClipboard(
                                            domain.domainName,
                                            "Domain Name"
                                        )
                                    }
                                >

                                    <Copy className="size-4" />

                                    Copy Domain

                                </DropdownMenuItem>

                                <DropdownMenuItem
                                    onClick={() => setAction("renewal")}
                                >

                                    <RefreshCw className="size-4" />

                                    Auto Renewal

                                </DropdownMenuItem>

                                <DropdownMenuItem
                                    disabled={isLoading}
                                    onClick={handleSync}
                                >

                                    <RefreshCw className="size-4" />

                                    Synchronize

                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                    className="text-destructive"
                                    onClick={() => setAction("delete")}
                                >

                                    <Trash2 className="size-4" />

                                    Remove Local Record

                                </DropdownMenuItem>

                            </DropdownMenuContent>

                        </DropdownMenu>

                    </div>

                </CardHeader>

                <CardContent className="space-y-4">

                    <div className="flex flex-wrap gap-2">

                        <DomainStatusBadge status={domain.status} />

                        <Badge variant="secondary">

                            {domain.autoRenew === null
                                ? "Renewal Unknown"
                                : domain.autoRenew
                                    ? "Auto Renew On"
                                    : "Auto Renew Off"
                            }

                        </Badge>

                        <Badge variant="outline">

                            {domain.locked === true ? (

                                <Lock className="size-3" />

                            ) : domain.locked === false ? (

                                <Unlock className="size-3" />

                            ) : null}

                            {domain.locked === null
                                ? "Lock Unknown"
                                : domain.locked
                                    ? "Locked"
                                    : "Unlocked"
                            }

                        </Badge>

                    </div>

                    <div className="rounded-lg border p-3">

                        <div className="flex items-center gap-2 text-xs text-muted-foreground">

                            <CalendarClock className="size-4" />

                            Expiration Date

                        </div>

                        <p className="mt-1 font-medium">

                            {formatDate(domain.domainExpiresAt)}

                        </p>

                        {remaining !== null && (

                            <p className={`mt-1 text-xs ${
                                remaining <= 30
                                    ? "text-amber-600"
                                    : "text-muted-foreground"
                            }`}>

                                {remaining < 0
                                    ? `Expired ${Math.abs(remaining)} days ago`
                                    : `${remaining} days remaining`
                                }

                            </p>

                        )}

                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">

                        <div>

                            <p className="text-muted-foreground">

                                Registered

                            </p>

                            <p>{formatDate(domain.domainCreatedAt)}</p>

                        </div>

                        <div>

                            <p className="text-muted-foreground">

                                Privacy

                            </p>

                            <p className="capitalize">

                                {domain.privacyMode ?? "Unknown"}

                            </p>

                        </div>

                    </div>

                </CardContent>

                <CardFooter className="flex justify-between gap-2 border-t pt-4">

                    <Button
                        variant="outline"
                        size="sm"
                        disabled={isLoading}
                        onClick={handleSync}
                    >

                        <RefreshCw
                            className={`size-4 ${
                                isLoading ? "animate-spin" : ""
                            }`}
                        />

                        Sync

                    </Button>

                    <Button
                        size="sm"
                        onClick={() =>
                            navigate(getDomainRoute(domain))
                        }
                    >

                        Manage

                        <ArrowUpRight className="size-4" />

                    </Button>

                </CardFooter>

            </Card>

            {action === "renewal" && (

                <DomainAutoRenewModal
                    domain={domain}
                    open
                    onOpenChange={open => {

                        if (!open) setAction(null);
                    }}
                />

            )}

            {action === "delete" && (

                <DeleteLocalDomainModal
                    domain={domain}
                    open
                    onOpenChange={open => {

                        if (!open) setAction(null);
                    }}
                />

            )}

        </>

    );
}