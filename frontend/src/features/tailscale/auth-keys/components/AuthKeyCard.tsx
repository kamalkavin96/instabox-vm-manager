import {
    KeyRound,
    CalendarDays,
    ArrowRight,
    Trash2,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
    Card,
    CardHeader,
    CardContent,
    CardFooter,
} from "@/components/ui/card";

import AuthKeyStatusBadge from "./AuthKeyStatusBadge";

import type { TailscaleAuthKey }
    from "../types/authKey.types";

interface Props {
    authKey: TailscaleAuthKey;
    accountName?: string;
    onRevoke: (key: TailscaleAuthKey) => void;
}

export default function AuthKeyCard({
    authKey,
    accountName,
    onRevoke,
}: Props) {

    const navigate = useNavigate();

    return (
        <Card className="transition-shadow hover:shadow-md">

            <CardHeader>

                <div className="flex items-start justify-between gap-3">

                    <div className="flex min-w-0 items-center gap-3">

                        <div className="rounded-lg bg-muted p-3">
                            <KeyRound className="size-6" />
                        </div>

                        <div className="min-w-0">

                            <h3 className="truncate font-semibold">
                                {authKey.description || "Auth Key"}
                            </h3>

                            <p className="text-xs text-muted-foreground">
                                {accountName ?? `Account ${authKey.accountId}`}
                            </p>

                        </div>

                    </div>

                    <AuthKeyStatusBadge status={authKey.status} />

                </div>

            </CardHeader>

            <CardContent className="space-y-4">

                <div className="rounded-lg border bg-muted/30 p-3">

                    <p className="text-xs text-muted-foreground">
                        Key Identifier
                    </p>

                    <p className="mt-1 break-all font-mono text-sm">
                        {authKey.keyId}
                    </p>

                </div>

                <div className="flex flex-wrap gap-2">

                    <Badge variant="secondary">
                        {authKey.reusable === null
                            ? "Unknown Type"
                            : authKey.reusable
                                ? "Reusable"
                                : "Single-use"}
                    </Badge>

                    {authKey.ephemeral && (
                        <Badge variant="outline">
                            Ephemeral
                        </Badge>
                    )}

                    {authKey.preauthorized && (
                        <Badge variant="outline">
                            Preauthorized
                        </Badge>
                    )}

                </div>

                <div className="flex flex-wrap gap-1">

                    {authKey.tags?.map(tag => (
                        <Badge
                            key={tag}
                            variant="outline"
                        >
                            {tag}
                        </Badge>
                    ))}

                </div>

                <div className="flex items-center gap-2 text-sm text-muted-foreground">

                    <CalendarDays className="size-4" />

                    Expires: {
                        authKey.expiresAt
                            ? new Date(authKey.expiresAt).toLocaleDateString()
                            : "Unknown"
                    }

                </div>

            </CardContent>

            <CardFooter className="gap-2 border-t pt-4">

                <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => navigate(
                        `/tailscale/auth-keys/${authKey.accountId}/${encodeURIComponent(authKey.keyId)}`
                    )}
                >
                    Details
                    <ArrowRight className="size-4" />
                </Button>

                <Button
                    variant="destructive"
                    size="icon"
                    disabled={authKey.status !== "AVAILABLE"}
                    onClick={() => onRevoke(authKey)}
                >
                    <Trash2 className="size-4" />
                </Button>

            </CardFooter>

        </Card>
    );
}