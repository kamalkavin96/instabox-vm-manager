import {
    ArrowUpRight,
    BadgeCheck,
    CalendarClock,
    KeyRound,
    Mail,
    MoreVertical,
    Trash2,
    Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@/components/ui/avatar";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { HuggingFaceAccount } from "../types/account.types";

interface Props {
    account: HuggingFaceAccount;
    onView: (account: HuggingFaceAccount) => void;
    onDelete: (account: HuggingFaceAccount) => void;
}

export default function AccountCard({
    account,
    onView,
    onDelete,
}: Props) {

    return (
        <div className="group rounded-xl border bg-card text-card-foreground shadow-sm transition-all hover:shadow-md">

            {/* Account Header */}

            <div className="flex items-start justify-between p-5">

                <div className="flex min-w-0 items-center gap-3">

                    <Avatar className="size-12 border">
                        <AvatarImage
                            src={account.avatarUrl ?? undefined}
                            alt={account.name}
                        />

                        <AvatarFallback>
                            {account.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0">

                        <div className="flex items-center gap-1.5">
                            <h3 className="truncate font-semibold">
                                {account.fullname || account.name}
                            </h3>

                            {account.emailVerified && (
                                <BadgeCheck className="size-4 shrink-0 text-blue-500" />
                            )}
                        </div>

                        <p className="truncate text-sm text-muted-foreground">
                            @{account.name}
                        </p>

                    </div>
                </div>

                <DropdownMenu>

                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Account actions"
                        >
                            <MoreVertical className="size-4" />
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end">

                        <DropdownMenuItem
                            onClick={() => onView(account)}
                        >
                            <ArrowUpRight className="mr-2 size-4" />
                            View Account
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => onDelete(account)}
                        >
                            <Trash2 className="mr-2 size-4" />
                            Remove Account
                        </DropdownMenuItem>

                    </DropdownMenuContent>
                </DropdownMenu>

            </div>

            {/* Account Badges */}

            <div className="flex flex-wrap gap-2 px-5 pb-4">

                <Badge variant={account.isPro ? "default" : "secondary"}>
                    {account.isPro ? "PRO" : "FREE"}
                </Badge>

                <Badge variant="outline" className="capitalize">
                    {account.tokenRole || "Unknown"} Access
                </Badge>

                {account.emailVerified && (
                    <Badge
                        variant="outline"
                        className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    >
                        Verified
                    </Badge>
                )}

            </div>

            {/* Account Information */}

            <div className="space-y-3 border-t px-5 py-4">

                <div className="flex items-center gap-2 text-sm">
                    <Mail className="size-4 shrink-0 text-muted-foreground" />

                    <span className="truncate">
                        {account.email || "Not available"}
                    </span>
                </div>

                <div className="flex items-center gap-2 text-sm">
                    <KeyRound className="size-4 shrink-0 text-muted-foreground" />

                    <span className="truncate">
                        {account.tokenDisplayName || "Unnamed token"}
                    </span>
                </div>

                <div className="flex items-center gap-2 text-sm">
                    <Wallet className="size-4 text-muted-foreground" />

                    <span className="capitalize">
                        {account.billingMode || "Not available"}
                    </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CalendarClock className="size-4 shrink-0" />

                    <span>
                        Synced:{" "}
                        {account.syncedAt
                            ? new Date(account.syncedAt).toLocaleString()
                            : "Never"}
                    </span>
                </div>

            </div>

            {/* Footer */}

            <div className="flex items-center justify-between border-t px-5 py-3">

                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="size-2 rounded-full bg-emerald-500" />
                    Registered
                </div>

                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onView(account)}
                >
                    Manage
                    <ArrowUpRight className="size-4" />
                </Button>

            </div>

        </div>
    );
}