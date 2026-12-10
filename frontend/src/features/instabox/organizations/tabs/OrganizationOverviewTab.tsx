import {
    Building2,
    Server,
    CalendarDays,
    Clock3,
    Fingerprint,
    ArrowRight,
    KeyRound,
    Settings,
} from "lucide-react";

import {
    Link,
    useSearchParams,
} from "react-router-dom";

import AppCopyButton from "@/components/common/AppCopyButton";

import { Button } from "@/components/ui/button";

import OrganizationSection from
    "../components/OrganizationSection";

import {
    formatOrganizationDate,
} from "../utils/organization.utils";

import type {
    OrganizationTabProps,
    OrganizationTabId,
} from "../types/organizationWorkspace.types";

export default function OrganizationOverviewTab({
    organization,
}: Readonly<OrganizationTabProps>) {

    const [, setSearchParams] = useSearchParams();

    const openTab = (tab: OrganizationTabId) => {

        setSearchParams((previous) => {

            const next = new URLSearchParams(previous);

            next.set("tab", tab);

            return next;
        });
    };

    const statistics = [
        {
            label: "Virtual Machines",
            value: organization.machineCount ?? 0,
            icon: Server,
            color: "text-blue-500",
        },
        {
            label: "Created",
            value: formatOrganizationDate(
                organization.createdAt
            ),
            icon: CalendarDays,
            color: "text-emerald-500",
        },
        {
            label: "Last Updated",
            value: formatOrganizationDate(
                organization.updatedAt
            ),
            icon: Clock3,
            color: "text-amber-500",
        },
    ];

    const information = [
        {
            label: "Organization Name",
            value: organization.organizationName,
            copyable: false,
        },
        {
            label: "Organization ID",
            value: organization.organizationId,
            copyable: true,
        },
        {
            label: "Internal ID",
            value: String(organization.id),
            copyable: true,
        },
        {
            label: "Created At",
            value: formatOrganizationDate(
                organization.createdAt
            ),
            copyable: false,
        },
        {
            label: "Updated At",
            value: formatOrganizationDate(
                organization.updatedAt
            ),
            copyable: false,
        },
    ];

    return (
        <div className="space-y-4">

            {/* Statistics */}

            <div className="
                grid grid-cols-1 gap-3
                sm:grid-cols-3
            ">
                {statistics.map((item) => {

                    const Icon = item.icon;

                    return (
                        <div
                            key={item.label}
                            className="
                                rounded-md border border-border
                                bg-card p-4
                            "
                        >
                            <div className="
                                flex items-center justify-between
                            ">
                                <span className="
                                    text-xs text-muted-foreground
                                ">
                                    {item.label}
                                </span>

                                <Icon
                                    className={`size-5 ${item.color}`}
                                />
                            </div>

                            <div className="
                                mt-3 text-xl font-semibold
                                break-words
                            ">
                                {item.value}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Organization Information */}

            <OrganizationSection
                title="Organization Information"
                description="Identity and registration details"
                icon={Building2}
                contentClassName="p-0"
            >
                <div className="divide-y divide-border">

                    {information.map((item) => (
                        <div
                            key={item.label}
                            className="
                                grid grid-cols-1 gap-2
                                px-5 py-3
                                sm:grid-cols-[180px_minmax(0,1fr)]
                                sm:items-center
                            "
                        >
                            <span className="
                                text-sm text-muted-foreground
                            ">
                                {item.label}
                            </span>

                            <div className="
                                flex min-w-0 items-center gap-2
                            ">
                                <span className="
                                    break-all text-sm font-medium
                                ">
                                    {item.value || "—"}
                                </span>

                                {item.copyable && item.value && (
                                    <AppCopyButton
                                        value={item.value}
                                        label={item.label}
                                    />
                                )}
                            </div>
                        </div>
                    ))}

                </div>
            </OrganizationSection>

            {/* Quick Actions */}

            <OrganizationSection
                title="Quick Actions"
                description="Manage organization resources"
                icon={Fingerprint}
            >
                <div className="
                    grid grid-cols-1 gap-3
                    md:grid-cols-3
                ">
                    <Button
                        variant="outline"
                        className="justify-between"
                        asChild
                    >
                        <Link
                            to={`/instabox/machines?organizationId=${encodeURIComponent(
                                organization.organizationId
                            )}`}
                        >
                            <Server className="size-4" />

                            View Machines

                            <ArrowRight className="ml-auto size-4" />
                        </Link>
                    </Button>

                    <Button
                        variant="outline"
                        className="justify-between"
                        onClick={() => openTab("secrets")}
                    >
                        <KeyRound className="size-4" />

                        Manage Secrets

                        <ArrowRight className="ml-auto size-4" />
                    </Button>

                    <Button
                        variant="outline"
                        className="justify-between"
                        onClick={() => openTab("settings")}
                    >
                        <Settings className="size-4" />

                        Settings

                        <ArrowRight className="ml-auto size-4" />
                    </Button>

                </div>
            </OrganizationSection>

        </div>
    );
}