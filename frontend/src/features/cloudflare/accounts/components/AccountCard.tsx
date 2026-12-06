import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    Cloud,
    Copy,
    MoreHorizontal,
    ArrowUpRight,
    KeyRound,
    Trash2,
    Clock,
} from "lucide-react";

import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { AccountStatusBadge } from "./AccountStatusBadge";
import { EditAccountModal } from "./EditAccountModal";
import { DeleteAccountModal } from "./DeleteAccountModal";
import { SyncAccountButton } from "./SyncAccountButton";

import type {
    CloudflareAccount,
} from "../types/account.types";

import {
    copyToClipboard,
    formatAccountType,
    formatRelativeTime,
} from "../utils/account.utils";

interface AccountCardProps {
    account: CloudflareAccount;
}

export function AccountCard({
    account,
}: AccountCardProps) {

    const navigate = useNavigate();

    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);

    const openDetails = () => {
        navigate(
            `/cloudflare/accounts/${encodeURIComponent(
                account.accountId
            )}`
        );
    };

    return (
        <>
            <Card
                className="group gap-0 overflow-hidden py-0
                           transition-all hover:border-orange-500/40
                           hover:shadow-md"
            >

                <CardHeader className="p-4">

                    <div className="flex items-start gap-3">

                        <div className="flex size-12 shrink-0 items-center
                                        justify-center rounded-xl
                                        bg-orange-500/10"
                        >
                            <Cloud className="size-7 text-orange-500" />
                        </div>

                        <div className="min-w-0 flex-1">

                            <button
                                onClick={openDetails}
                                className="block max-w-full truncate
                                           text-left font-semibold
                                           hover:text-orange-500"
                            >
                                {account.name}
                            </button>

                            <Badge
                                variant="secondary"
                                className="mt-1"
                            >
                                {formatAccountType(account.type)}
                            </Badge>

                        </div>

                        <DropdownMenu>

                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Account actions"
                                >
                                    <MoreHorizontal className="size-4" />
                                </Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end">

                                <DropdownMenuItem onClick={openDetails}>
                                    <ArrowUpRight className="size-4" />
                                    View Details
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                    onClick={() => setEditOpen(true)}
                                >
                                    <KeyRound className="size-4" />
                                    Update API Token
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                    onClick={() =>
                                        copyToClipboard(
                                            account.accountId,
                                            "Account ID"
                                        )
                                    }
                                >
                                    <Copy className="size-4" />
                                    Copy Account ID
                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                    className="text-destructive"
                                    onClick={() => setDeleteOpen(true)}
                                >
                                    <Trash2 className="size-4" />
                                    Remove Account
                                </DropdownMenuItem>

                            </DropdownMenuContent>

                        </DropdownMenu>

                    </div>

                </CardHeader>

                <CardContent className="space-y-4 px-4 pb-4">

                    <div className="rounded-md border bg-muted/30 p-2.5">

                        <p className="text-xs text-muted-foreground">
                            Account ID
                        </p>

                        <div className="mt-1 flex items-center gap-2">

                            <code className="min-w-0 flex-1 truncate text-xs">
                                {account.accountId}
                            </code>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                aria-label="Copy account ID"
                                onClick={() =>
                                    copyToClipboard(
                                        account.accountId,
                                        "Account ID"
                                    )
                                }
                            >
                                <Copy className="size-3.5" />
                            </Button>

                        </div>

                    </div>

                    <div className="flex items-center justify-between">

                        <span className="text-sm text-muted-foreground">
                            Two-factor authentication
                        </span>

                        <AccountStatusBadge
                            enabled={account.enforceTwoFactor}
                            enabledLabel="Enforced"
                            disabledLabel="Not enforced"
                        />

                    </div>

                    <div className="flex items-center justify-between">

                        <span className="text-sm text-muted-foreground">
                            API Access
                        </span>

                        <AccountStatusBadge
                            enabled={account.apiAccessEnabled}
                        />

                    </div>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">

                        <Clock className="size-3.5" />

                        {formatRelativeTime(account.syncedAt)}

                    </div>

                </CardContent>

                <CardFooter className="flex justify-between gap-2 border-t bg-muted/20 p-3">

                    <SyncAccountButton
                        accountId={account.accountId}
                    />

                    <Button
                        size="sm"
                        onClick={openDetails}
                    >
                        Manage

                        <ArrowUpRight className="size-4" />
                    </Button>

                </CardFooter>

            </Card>

            <EditAccountModal
                account={account}
                open={editOpen}
                onOpenChange={setEditOpen}
            />

            <DeleteAccountModal
                account={account}
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
            />
        </>
    );
}