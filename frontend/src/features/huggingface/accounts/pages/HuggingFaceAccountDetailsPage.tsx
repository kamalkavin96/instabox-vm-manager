import { useNavigate, useParams } from "react-router-dom";

import {
    ArrowLeft,
    BadgeCheck,
    Loader2,
    RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@/components/ui/avatar";

import AppPageHeader from "@/components/common/AppPageHeader";

import { useGetHuggingFaceAccountQuery } from "../api/huggingFaceAccountApi";

import { Boxes } from "lucide-react";

import SyncSpacesButton from
    "@/features/huggingface/spaces/components/SyncSpacesButton";

import { Database } from "lucide-react";

import SyncBucketsButton from
    "@/features/huggingface/buckets/components/SyncBucketsButton";

export default function HuggingFaceAccountDetailsPage() {

    const { accountId } = useParams<{ accountId: string }>();

    const navigate = useNavigate();

    const {
        data: account,
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetHuggingFaceAccountQuery(accountId ?? "", {
        skip: !accountId,
    });

    if (isLoading) {
        return (
            <div className="flex min-h-[400px] items-center justify-center">
                <Loader2 className="size-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (isError || !account) {
        return (
            <div className="space-y-4 rounded-xl border p-8 text-center">

                <h2 className="font-semibold">
                    Unable to load account
                </h2>

                <Button
                    variant="outline"
                    onClick={() => navigate("/huggingface/accounts")}
                >
                    <ArrowLeft className="size-4" />
                    Back to Accounts
                </Button>

            </div>
        );
    }

    const details = [
        {
            label: "Account ID",
            value: account.accountId,
        },
        {
            label: "Username",
            value: account.name,
        },
        {
            label: "Full Name",
            value: account.fullname,
        },
        {
            label: "Email",
            value: account.email,
        },
        {
            label: "Email Verified",
            value: account.emailVerified == null
                ? "Unknown"
                : account.emailVerified ? "Yes" : "No",
        },
        {
            label: "Subscription",
            value: account.isPro == null
                ? "Unknown"
                : account.isPro ? "PRO" : "FREE",
        },
        {
            label: "Billing Mode",
            value: account.billingMode,
        },
        {
            label: "Payment Enabled",
            value: account.canPay == null
                ? "Unknown"
                : account.canPay ? "Yes" : "No",
        },
        {
            label: "Token Name",
            value: account.tokenDisplayName,
        },
        {
            label: "Token Permission",
            value: account.tokenRole,
        },
        {
            label: "Last Synced",
            value: account.syncedAt
                ? new Date(account.syncedAt).toLocaleString()
                : "Never",
        },
    ];

    return (
        <div className="space-y-6">

            <AppPageHeader
                title={account.fullname || account.name}
                subtitle="Manage Hugging Face account information."
                actions={
                    <div className="flex gap-2">

                        <Button
                            variant="outline"
                            onClick={() =>
                                navigate("/huggingface/accounts")
                            }
                        >
                            <ArrowLeft className="size-4" />
                            Accounts
                        </Button>

                        <Button
                            variant="outline"
                            disabled={isFetching}
                            onClick={() => refetch()}
                        >
                            <RefreshCw
                                className={`size-4 ${isFetching ? "animate-spin" : ""
                                    }`}
                            />
                            Refresh
                        </Button>

                        <SyncSpacesButton accountId={account.accountId} />

                        <Button
                            variant="outline"
                            onClick={() =>
                                navigate(
                                    `/huggingface/spaces?accountId=${encodeURIComponent(account.accountId)}`
                                )
                            }
                        >
                            <Boxes className="size-4" />
                            View Spaces
                        </Button>

                        <SyncBucketsButton accountId={account.accountId} />

                        <Button
                            variant="outline"
                            onClick={() =>
                                navigate(
                                    `/huggingface/buckets?accountId=${encodeURIComponent(account.accountId)}`
                                )
                            }
                        >
                            <Database className="size-4" />

                            View Buckets
                        </Button>

                    </div>
                }
            />

            {/* Profile */}

            <div className="flex items-center gap-5 rounded-xl border bg-card p-6">

                <Avatar className="size-20 border">
                    <AvatarImage
                        src={account.avatarUrl ?? undefined}
                        alt={account.name}
                    />

                    <AvatarFallback className="text-xl">
                        {account.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                </Avatar>

                <div className="space-y-2">

                    <div className="flex items-center gap-2">

                        <h2 className="text-xl font-semibold">
                            {account.fullname || account.name}
                        </h2>

                        {account.emailVerified && (
                            <BadgeCheck className="size-5 text-blue-500" />
                        )}

                    </div>

                    <p className="text-sm text-muted-foreground">
                        @{account.name}
                    </p>

                    <div className="flex gap-2">

                        <Badge variant="secondary">
                            {account.isPro ? "PRO" : "FREE"}
                        </Badge>

                        <Badge variant="outline">
                            {account.tokenRole || "Unknown"} Access
                        </Badge>

                    </div>
                </div>
            </div>

            {/* Account Information */}

            <div className="rounded-xl border bg-card">

                <div className="border-b p-5">
                    <h3 className="font-semibold">
                        Account Information
                    </h3>

                    <p className="text-sm text-muted-foreground">
                        Account details retrieved from Hugging Face.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-2 xl:grid-cols-3">

                    {details.map((detail) => (
                        <div
                            key={detail.label}
                            className="space-y-1"
                        >
                            <p className="text-xs font-medium text-muted-foreground">
                                {detail.label}
                            </p>

                            <p className="break-all text-sm font-medium">
                                {detail.value ?? "Not available"}
                            </p>
                        </div>
                    ))}

                </div>

            </div>

        </div>
    );
}