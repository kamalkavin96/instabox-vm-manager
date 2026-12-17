import { useEffect, useState } from "react";

import {
    Search,
    X,
    FilterX,
    Check,
    ChevronsUpDown,
    ChevronLeft,
    ChevronRight,
    Loader2,
} from "lucide-react";

import { skipToken } from "@reduxjs/toolkit/query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

import {
    useGetAtlasAccountsQuery,
    useGetAtlasAccountQuery,
} from "../../accounts/api/atlasAccountApi";

import {
    useGetAtlasOrganizationsQuery,
    useGetAtlasOrganizationQuery,
} from "../../organizations/api/atlasOrganizationApi";

import {
    useGetAtlasProjectsQuery,
    useGetAtlasProjectQuery,
} from "../../projects/api/atlasProjectApi";

import type {
    AtlasDeploymentType,
    AtlasResourceStatus,
    AtlasSyncStatus,
} from "../../common/types/atlas.enums";

import {
    formatAtlasEnum,
} from "../../common/utils/atlasFormat.utils";


// ============================================================
// FILTER TYPES
// ============================================================

export interface AtlasClusterFilters {
    search: string;
    accountId: string;
    organizationId: string;
    projectId: string;
    deploymentType: AtlasDeploymentType | "ALL";
    providerName: string;
    regionName: string;
    resourceStatus: AtlasResourceStatus | "ALL";
    syncStatus: AtlasSyncStatus | "ALL";
}

export const DEFAULT_CLUSTER_FILTERS: AtlasClusterFilters = {
    search: "",
    accountId: "ALL",
    organizationId: "ALL",
    projectId: "ALL",
    deploymentType: "ALL",
    providerName: "ALL",
    regionName: "",
    resourceStatus: "ALL",
    syncStatus: "ALL",
};


// ============================================================
// RESOURCE SELECTOR
// ============================================================

type ResourceKind = "account" | "organization" | "project";

interface ResourceSelectorProps {
    kind: ResourceKind;
    value: string;
    accountId?: string;
    organizationId?: string;
    disabled?: boolean;
    onChange: (value: string) => void;
}

const RESOURCE_LABELS = {
    account: "Accounts",
    organization: "Organizations",
    project: "Projects",
};

function ResourceSelector({
    kind,
    value,
    accountId,
    organizationId,
    disabled = false,
    onChange,
}: ResourceSelectorProps) {

    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [page, setPage] = useState(0);

    useEffect(() => {
        const timeout = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(0);
        }, 300);

        return () => clearTimeout(timeout);
    }, [search]);

    const enabled = open && !disabled;

    const params = {
        page,
        size: 10,
        search: debouncedSearch || undefined,
        sortDirection: "asc" as const,
    };

    const accounts = useGetAtlasAccountsQuery(
        enabled && kind === "account"
            ? {
                ...params,
                sortBy: "accountName",
            }
            : skipToken,
    );

    const organizations = useGetAtlasOrganizationsQuery(
        enabled && kind === "organization"
            ? {
                ...params,
                accountId,
                sortBy: "organizationName",
            }
            : skipToken,
    );

    const projects = useGetAtlasProjectsQuery(
        enabled && kind === "project"
            ? {
                ...params,
                accountId,
                organizationId,
                sortBy: "projectName",
            }
            : skipToken,
    );

    const selectedAccount = useGetAtlasAccountQuery(
        kind === "account" && value !== "ALL"
            ? value
            : skipToken,
    );

    const selectedOrganization = useGetAtlasOrganizationQuery(
        kind === "organization" && value !== "ALL"
            ? value
            : skipToken,
    );

    const selectedProject = useGetAtlasProjectQuery(
        kind === "project" && value !== "ALL"
            ? value
            : skipToken,
    );

    const query =
        kind === "account"
            ? accounts
            : kind === "organization"
                ? organizations
                : projects;

    const options =
        kind === "account"
            ? (accounts.currentData?.content ?? []).map(item => ({
                id: item.id,
                name: item.accountName,
            }))
            : kind === "organization"
                ? (organizations.currentData?.content ?? []).map(item => ({
                    id: item.id,
                    name: item.organizationName,
                }))
                : (projects.currentData?.content ?? []).map(item => ({
                    id: item.id,
                    name: item.projectName,
                }));

    const selectedName =
        kind === "account"
            ? selectedAccount.currentData?.accountName
            : kind === "organization"
                ? selectedOrganization.currentData?.organizationName
                : selectedProject.currentData?.projectName;

    const totalPages = query.currentData?.totalPages ?? 0;
    const label = RESOURCE_LABELS[kind];

    const handleSelect = (nextValue: string) => {
        onChange(nextValue);
        setOpen(false);
        setSearch("");
        setDebouncedSearch("");
        setPage(0);
    };

    return (
        <Popover
            open={enabled}
            onOpenChange={setOpen}
        >
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    disabled={disabled}
                    aria-label={`Select ${label}`}
                    aria-expanded={enabled}
                    className="w-full justify-between sm:w-48"
                >
                    <span className="truncate">
                        {value === "ALL"
                            ? `All ${label}`
                            : selectedName ?? value}
                    </span>

                    <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>

            <PopoverContent
                align="start"
                className="w-72 space-y-3 p-3"
            >
                <Input
                    value={search}
                    placeholder={`Search ${label.toLowerCase()}...`}
                    onChange={event => setSearch(event.target.value)}
                />

                <Button
                    variant="ghost"
                    className="w-full justify-start"
                    onClick={() => handleSelect("ALL")}
                >
                    <Check
                        className={`mr-2 size-4 ${
                            value === "ALL"
                                ? "opacity-100"
                                : "opacity-0"
                        }`}
                    />

                    All {label}
                </Button>

                <div className="max-h-64 space-y-1 overflow-y-auto">

                    {query.isFetching ? (
                        <div className="flex justify-center p-4">
                            <Loader2 className="size-5 animate-spin" />
                        </div>
                    ) : query.isError ? (
                        <div className="space-y-2 p-3 text-center">
                            <p className="text-xs text-destructive">
                                Unable to load resources.
                            </p>

                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => void query.refetch()}
                            >
                                Retry
                            </Button>
                        </div>
                    ) : options.length === 0 ? (
                        <p className="p-3 text-center text-xs text-muted-foreground">
                            No resources found.
                        </p>
                    ) : (
                        options.map(option => (
                            <Button
                                key={option.id}
                                variant="ghost"
                                className="w-full justify-start"
                                onClick={() => handleSelect(option.id)}
                            >
                                <Check
                                    className={`mr-2 size-4 shrink-0 ${
                                        value === option.id
                                            ? "opacity-100"
                                            : "opacity-0"
                                    }`}
                                />

                                <span className="truncate">
                                    {option.name}
                                </span>
                            </Button>
                        ))
                    )}

                </div>

                {totalPages > 1 && (
                    <div className="flex items-center justify-between border-t pt-2">

                        <Button
                            variant="outline"
                            size="icon"
                            className="size-7"
                            aria-label="Previous resource page"
                            disabled={page === 0 || query.isFetching}
                            onClick={() => setPage(previous => previous - 1)}
                        >
                            <ChevronLeft className="size-4" />
                        </Button>

                        <span className="text-xs text-muted-foreground">
                            {page + 1} / {totalPages}
                        </span>

                        <Button
                            variant="outline"
                            size="icon"
                            className="size-7"
                            aria-label="Next resource page"
                            disabled={
                                page + 1 >= totalPages
                                || query.isFetching
                            }
                            onClick={() => setPage(previous => previous + 1)}
                        >
                            <ChevronRight className="size-4" />
                        </Button>

                    </div>
                )}

            </PopoverContent>
        </Popover>
    );
}


// ============================================================
// FILTER SELECT
// ============================================================

interface FilterSelectProps {
    value: string;
    label: string;
    options: readonly string[];
    onChange: (value: string) => void;
}

function FilterSelect({
    value,
    label,
    options,
    onChange,
}: FilterSelectProps) {

    return (
        <Select value={value} onValueChange={onChange}>

            <SelectTrigger
                className="w-full sm:w-40"
                aria-label={label}
            >
                <SelectValue />
            </SelectTrigger>

            <SelectContent>

                <SelectItem value="ALL">
                    {label}
                </SelectItem>

                {options.map(option => (
                    <SelectItem key={option} value={option}>
                        {option === "SUCCESS"
                            ? "Synced"
                            : option === "PARTIAL_SUCCESS"
                                ? "Partially Synced"
                                : ["AWS", "GCP", "AZURE"].includes(option)
                                    ? option
                                    : formatAtlasEnum(option)}
                    </SelectItem>
                ))}

            </SelectContent>
        </Select>
    );
}


// ============================================================
// TOOLBAR
// ============================================================

interface AtlasClustersToolbarProps {
    filters: AtlasClusterFilters;
    hideAccountFilter?: boolean;
    hideOrganizationFilter?: boolean;
    hideProjectFilter?: boolean;
    scopeDisabled?: boolean;
    hasFilters?: boolean;
    onChange: (patch: Partial<AtlasClusterFilters>) => void;
    onReset: () => void;
}

export default function AtlasClustersToolbar({
    filters,
    hideAccountFilter = false,
    hideOrganizationFilter = false,
    hideProjectFilter = false,
    scopeDisabled = false,
    hasFilters = false,
    onChange,
    onReset,
}: AtlasClustersToolbarProps) {

    const accountId =
        filters.accountId === "ALL"
            ? undefined
            : filters.accountId;

    const organizationId =
        filters.organizationId === "ALL"
            ? undefined
            : filters.organizationId;

    return (
        <div className="space-y-3">

            <div className="flex flex-wrap items-center gap-3">

                <div className="relative min-w-48 flex-1">

                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                        value={filters.search}
                        placeholder="Search clusters..."
                        aria-label="Search clusters"
                        className="pl-9 pr-9"
                        onChange={event =>
                            onChange({ search: event.target.value })
                        }
                    />

                    {filters.search && (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="absolute right-0 top-0 h-full w-9"
                            aria-label="Clear search"
                            onClick={() => onChange({ search: "" })}
                        >
                            <X className="size-4" />
                        </Button>
                    )}

                </div>

                {!hideAccountFilter && (
                    <ResourceSelector
                        kind="account"
                        value={filters.accountId}
                        disabled={scopeDisabled}
                        onChange={value =>
                            onChange({
                                accountId: value,
                                organizationId: "ALL",
                                projectId: "ALL",
                            })
                        }
                    />
                )}

                {!hideOrganizationFilter && (
                    <ResourceSelector
                        key={`org:${filters.accountId}`}
                        kind="organization"
                        value={filters.organizationId}
                        accountId={accountId}
                        disabled={scopeDisabled}
                        onChange={value =>
                            onChange({
                                organizationId: value,
                                projectId: "ALL",
                            })
                        }
                    />
                )}

                {!hideProjectFilter && (
                    <ResourceSelector
                        key={`project:${filters.accountId}:${filters.organizationId}`}
                        kind="project"
                        value={filters.projectId}
                        accountId={accountId}
                        organizationId={organizationId}
                        disabled={scopeDisabled}
                        onChange={value =>
                            onChange({ projectId: value })
                        }
                    />
                )}

            </div>

            <div className="flex flex-wrap items-center gap-3">

                <FilterSelect
                    value={filters.deploymentType}
                    label="All Deployments"
                    options={["FREE", "FLEX", "DEDICATED", "UNKNOWN"]}
                    onChange={value =>
                        onChange({
                            deploymentType:
                                value as AtlasClusterFilters["deploymentType"],
                        })
                    }
                />

                <FilterSelect
                    value={filters.providerName}
                    label="All Providers"
                    options={["AWS", "GCP", "AZURE"]}
                    onChange={value =>
                        onChange({
                            providerName: value,
                            regionName: "",
                        })
                    }
                />

                <Input
                    value={filters.regionName}
                    placeholder="Region code..."
                    aria-label="Atlas region code"
                    className="w-full sm:w-44"
                    onChange={event =>
                        onChange({
                            regionName: event.target.value,
                        })
                    }
                />

                <FilterSelect
                    value={filters.resourceStatus}
                    label="All Statuses"
                    options={["ACTIVE", "UNAVAILABLE", "UNKNOWN"]}
                    onChange={value =>
                        onChange({
                            resourceStatus:
                                value as AtlasClusterFilters["resourceStatus"],
                        })
                    }
                />

                <FilterSelect
                    value={filters.syncStatus}
                    label="All Sync Statuses"
                    options={[
                        "PENDING",
                        "SYNCING",
                        "SUCCESS",
                        "PARTIAL_SUCCESS",
                        "FAILED",
                    ]}
                    onChange={value =>
                        onChange({
                            syncStatus:
                                value as AtlasClusterFilters["syncStatus"],
                        })
                    }
                />

                {hasFilters && (
                    <Button
                        variant="ghost"
                        disabled={scopeDisabled}
                        onClick={onReset}
                    >
                        <FilterX className="mr-2 size-4" />
                        Reset
                    </Button>
                )}

            </div>

        </div>
    );
}
