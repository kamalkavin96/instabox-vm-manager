import { useState, type ReactNode } from "react";

import {
    UserRound,
    KeyRound,
    Clock3,
    CheckCircle2,
    CircleAlert,
    Copy,
    Check,
    type LucideIcon,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import type {
    AivenAccount,
} from "../types/aivenAccount.types";


// =============================================================
// PROPS
// =============================================================

interface AccountOverviewProps {

    account: AivenAccount;

    busy?: boolean;

    onUpdateToken: () => void;

}


// =============================================================
// DATE FORMAT
// =============================================================

function formatDateTime(value?: string | null): string {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
    }).format(date);

}


// =============================================================
// INFORMATION CARD
// =============================================================

interface InformationCardProps {

    title: string;

    icon: LucideIcon;

    children: ReactNode;

}


function InformationCard({
    title,
    icon: Icon,
    children,
}: InformationCardProps) {

    return (

        <section className="rounded-lg border bg-card">

            <div className="
                flex items-center gap-2
                border-b px-4 py-3
            ">

                <Icon className="size-4 text-muted-foreground" />

                <h3 className="text-sm font-semibold">
                    {title}
                </h3>

            </div>

            <div className="p-4">

                {children}

            </div>

        </section>

    );

}


// =============================================================
// INFORMATION FIELD
// =============================================================

function InformationField({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {

    return (

        <div className="
            grid grid-cols-1 gap-1
            py-2.5
            sm:grid-cols-[140px_minmax(0,1fr)]
            sm:gap-3
        ">

            <dt className="text-xs font-medium text-muted-foreground">

                {label}

            </dt>

            <dd className="min-w-0 break-words text-sm">

                {children ?? "—"}

            </dd>

        </div>

    );

}


// =============================================================
// COPYABLE VALUE
// =============================================================

function CopyableValue({
    value,
}: {
    value: string;
}) {

    const [copied, setCopied] = useState(false);


    async function handleCopy() {

        try {

            await navigator.clipboard.writeText(value);

            setCopied(true);

            toast.success("Copied to clipboard");

        } catch {

            toast.error("Unable to copy value");

        }

    }


    return (

        <div className="flex min-w-0 items-center gap-2">

            <span className="break-all font-mono text-xs">
                {value}
            </span>

            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-6 shrink-0"
                aria-label="Copy value"
                onClick={handleCopy}
            >

                {copied ? (

                    <Check className="size-3.5 text-green-600" />

                ) : (

                    <Copy className="size-3.5 text-muted-foreground" />

                )}

            </Button>

        </div>

    );

}


// =============================================================
// ACCOUNT OVERVIEW
// =============================================================

export function AccountOverview({
    account,
    busy = false,
    onUpdateToken,
}: AccountOverviewProps) {

    const active =
        account.state?.toLowerCase() === "active";


    return (

        <div className="
            grid grid-cols-1 items-start gap-4
            xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]
        ">

            {/* ACCOUNT INFORMATION */}

            <InformationCard
                title="Account Information"
                icon={UserRound}
            >

                <dl className="divide-y divide-border">

                    <InformationField label="Full Name">

                        {account.realName || "—"}

                    </InformationField>


                    <InformationField label="Email">

                        {account.email || "—"}

                    </InformationField>


                    <InformationField label="User ID">

                        <CopyableValue value={account.userId} />

                    </InformationField>


                    <InformationField label="Status">

                        <span className={`
                            inline-flex items-center gap-1.5
                            rounded px-2 py-0.5
                            text-[11px] font-semibold uppercase
                            ${active
                                ? "bg-green-500/10 text-green-700 dark:text-green-400"
                                : "bg-muted text-muted-foreground"
                            }
                        `}>

                            <span className={`
                                size-1.5 rounded-full
                                ${active
                                    ? "bg-green-600 dark:bg-green-400"
                                    : "bg-muted-foreground"
                                }
                            `} />

                            {account.state || "Unknown"}

                        </span>

                    </InformationField>


                    <InformationField label="Tenant">

                        {account.tenant || "—"}

                    </InformationField>


                    <InformationField label="Country">

                        {account.country || "—"}

                    </InformationField>


                    <InformationField label="Department">

                        {account.department || "—"}

                    </InformationField>


                    <InformationField label="Job Title">

                        {account.jobTitle || "—"}

                    </InformationField>


                    <InformationField label="Database ID">

                        <CopyableValue value={account.id} />

                    </InformationField>

                </dl>

            </InformationCard>


            <div className="space-y-4">

                {/* API TOKEN */}

                <InformationCard
                    title="API Token"
                    icon={KeyRound}
                >

                    <div className="space-y-4">

                        <div className="flex items-center gap-3">

                            <div className={`
                                flex size-9 shrink-0
                                items-center justify-center
                                rounded-md
                                ${account.tokenConfigured
                                    ? "bg-green-500/10 text-green-700 dark:text-green-400"
                                    : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                                }
                            `}>

                                {account.tokenConfigured ? (

                                    <CheckCircle2 className="size-5" />

                                ) : (

                                    <CircleAlert className="size-5" />

                                )}

                            </div>


                            <div className="space-y-0.5">

                                <p className="text-sm font-medium">

                                    {account.tokenConfigured
                                        ? "Token Configured"
                                        : "Token Not Configured"}

                                </p>

                                <p className="text-xs text-muted-foreground">

                                    {account.tokenConfigured
                                        ? "API token is stored securely."
                                        : "Configure an API token to synchronize."}

                                </p>

                            </div>

                        </div>


                        <Button
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={onUpdateToken}
                        >

                            <KeyRound className="size-3.5" />

                            Update Token

                        </Button>

                    </div>

                </InformationCard>


                {/* TIMESTAMPS */}

                <InformationCard
                    title="Timestamps"
                    icon={Clock3}
                >

                    <dl className="space-y-4">

                        <div className="space-y-1">

                            <dt className="text-xs text-muted-foreground">
                                Aiven Account Created
                            </dt>

                            <dd className="text-sm font-medium">

                                {formatDateTime(account.createTime)}

                            </dd>

                        </div>


                        <div className="space-y-1">

                            <dt className="text-xs text-muted-foreground">
                                Registered At
                            </dt>

                            <dd className="text-sm font-medium">

                                {formatDateTime(account.createdAt)}

                            </dd>

                        </div>


                        <div className="space-y-1">

                            <dt className="text-xs text-muted-foreground">
                                Last Updated
                            </dt>

                            <dd className="text-sm font-medium">

                                {formatDateTime(account.updatedAt)}

                            </dd>

                        </div>

                    </dl>

                </InformationCard>

            </div>

        </div>

    );

}