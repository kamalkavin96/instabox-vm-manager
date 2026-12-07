import {
    Network,
    Monitor,
    ShieldCheck,
    ShieldAlert,
    ArrowRight,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import {
    Card,
    CardContent,
    CardHeader,
    CardFooter,
} from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";

import { Button } from "@/components/ui/button";

import type { TailscaleAccount }
    from "../types/tailscaleAccount.types";

import SyncTailscaleAccountsButton
    from "./SyncTailscaleAccountsButton";

interface Props {
    account: TailscaleAccount;
}

export default function TailscaleAccountCard({
    account,
}: Props) {

    const navigate = useNavigate();

    return (

        <Card className="transition-shadow hover:shadow-md">

            <CardHeader>

                <div className="flex items-start justify-between gap-3">

                    <div className="flex items-center gap-3">

                        <div className="rounded-lg bg-muted p-3">

                            <Network className="size-6" />

                        </div>

                        <div className="min-w-0">

                            <h3 className="font-semibold">
                                {account.accountName}
                            </h3>

                            <p className="break-all text-sm text-muted-foreground">
                                {account.tailnet}
                            </p>

                        </div>

                    </div>

                    <Badge
                        variant={
                            account.credentialsVerified
                                ? "secondary"
                                : "destructive"
                        }
                    >

                        {account.credentialsVerified ? (

                            <ShieldCheck className="mr-1 size-3" />

                        ) : (

                            <ShieldAlert className="mr-1 size-3" />

                        )}

                        {account.credentialsVerified
                            ? "Verified"
                            : "Unverified"}

                    </Badge>

                </div>

            </CardHeader>

            <CardContent className="space-y-4">

                <div className="rounded-lg border p-4">

                    <div className="flex items-center gap-2 text-sm
                        text-muted-foreground">

                        <Monitor className="size-4" />

                        Registered Devices

                    </div>

                    <div className="mt-2 text-3xl font-bold">

                        {account.deviceCount}

                    </div>

                </div>

                <div className="flex justify-between text-sm">

                    <span className="text-muted-foreground">
                        Authentication
                    </span>

                    <Badge variant="outline">

                        {account.authenticationType === "OAUTH_CLIENT"
                            ? "OAuth"
                            : "API Token"}

                    </Badge>

                </div>

                <div className="flex justify-between gap-2 text-xs">

                    <span className="text-muted-foreground">
                        Last synchronized
                    </span>

                    <span>

                        {account.syncedAt
                            ? new Date(account.syncedAt).toLocaleString()
                            : "Never"}

                    </span>

                </div>

            </CardContent>

            <CardFooter className="flex justify-between gap-2 border-t pt-4">

                <SyncTailscaleAccountsButton
                    accountId={account.id}
                />

                <Button
                    onClick={() =>
                        navigate(`/tailscale/accounts/${account.id}`)
                    }
                >

                    Manage

                    <ArrowRight className="size-4" />

                </Button>

            </CardFooter>

        </Card>
    );
}