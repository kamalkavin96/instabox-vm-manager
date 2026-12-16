import { useState } from "react";

import {
    Search,
    Users,
    Building2,
    FolderKanban,
    Database,
    Activity,
    Cloud,
    Layers3,
    SlidersHorizontal,
    X,
    ChevronDown,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { getServiceTypeConfig } from "./ServiceTypeBadge";
import type { ServiceFilterKey, ServiceFilterValues } from "../hook/useServiceFilters";



// ============================================================
// TYPES
// ============================================================

interface FilterOption {
    value: string;
    label: string;
}

interface FilterSelectProps {
    label: string;
    icon: LucideIcon;
    value: string;
    options: FilterOption[];
    onChange: (value: string) => void;
    disabled?: boolean;
}

interface ServiceFiltersProps {
    filters: ServiceFilterValues;

    accounts: FilterOption[];
    organizations: FilterOption[];
    projects: FilterOption[];

    serviceTypes: string[];
    states: string[];
    clouds: string[];
    plans: string[];

    totalCount: number;
    filteredCount: number;

    activeFilterCount: number;
    hasFilters: boolean;

    loading?: boolean;
    accountsUnavailable?: boolean;

    onChange: (
        key: ServiceFilterKey,
        value: string,
    ) => void;

    onReset: () => void;
}


// ============================================================
// FILTER LABELS
// ============================================================

const FILTER_LABELS: Record<ServiceFilterKey, string> = {
    search: "Search",
    account: "Account",
    organization: "Organization",
    project: "Project",
    serviceType: "Type",
    state: "State",
    cloud: "Cloud",
    plan: "Plan",
};


// ============================================================
// REUSABLE FILTER SELECT
// ============================================================

function FilterSelect({
    label,
    icon: Icon,
    value,
    options,
    onChange,
    disabled = false,
}: FilterSelectProps) {

    const selectedLabel =
        options.find(option => option.value === value)?.label;

    const selectedOptionMissing =
        Boolean(value) &&
        !options.some(option => option.value === value);

    return (
        <div
            className={`
                relative flex min-w-0 items-center
                rounded-md border bg-background
                transition-colors
                ${value ? "border-foreground/30 bg-muted/30" : ""}
                ${disabled ? "opacity-50" : "hover:border-foreground/30"}
            `}
        >
            <Icon
                className="
                    pointer-events-none absolute left-2.5
                    size-3.5 text-muted-foreground
                "
            />

            <select
                aria-label={label}
                title={selectedLabel || value || label}
                value={value}
                disabled={disabled}
                onChange={event => onChange(event.target.value)}
                className="
                    h-8 w-full min-w-0 appearance-none
                    truncate rounded-md bg-transparent
                    pl-8 pr-7 text-xs
                    outline-none
                    focus-visible:ring-1
                    focus-visible:ring-ring
                    disabled:cursor-not-allowed
                "
            >
                <option value="">
                    {label}
                </option>

                {selectedOptionMissing && (
                    <option value={value}>
                        {value}
                    </option>
                )}

                {options.map(option => (
                    <option
                        key={option.value}
                        value={option.value}
                    >
                        {option.label}
                    </option>
                ))}
            </select>

            <ChevronDown
                className="
                    pointer-events-none absolute right-2
                    size-3.5 text-muted-foreground
                "
            />
        </div>
    );
}


// ============================================================
// ACTIVE FILTER BADGE
// ============================================================

function ActiveFilterBadge({
    label,
    value,
    onRemove,
}: {
    label: string;
    value: string;
    onRemove: () => void;
}) {
    return (
        <span
            className="
                inline-flex h-6 max-w-full items-center
                gap-1.5 rounded-md border
                bg-muted/40 px-2 text-xs
            "
        >
            <span className="text-muted-foreground">
                {label}:
            </span>

            <span
                title={value}
                className="max-w-48 truncate font-medium"
            >
                {value}
            </span>

            <button
                type="button"
                aria-label={`Remove ${label} filter`}
                onClick={onRemove}
                className="
                    flex size-4 shrink-0 items-center
                    justify-center rounded
                    text-muted-foreground
                    hover:bg-muted
                    hover:text-foreground
                "
            >
                <X className="size-3" />
            </button>
        </span>
    );
}


// ============================================================
// UTILITIES
// ============================================================

function toOptions(values: string[]): FilterOption[] {
    return values.map(value => ({
        value,
        label: value,
    }));
}


// ============================================================
// MAIN COMPONENT
// ============================================================

export function ServiceFilters({
    filters,

    accounts,
    organizations,
    projects,

    serviceTypes,
    states,
    clouds,
    plans,

    totalCount,
    filteredCount,

    activeFilterCount,
    hasFilters,

    loading = false,
    accountsUnavailable = false,

    onChange,
    onReset,
}: ServiceFiltersProps) {

    const [showAdvanced, setShowAdvanced] = useState(false);


    // SERVICE TYPE OPTIONS

    const typeOptions = serviceTypes.map(value => ({
        value,
        label: getServiceTypeConfig(value).label,
    }));


    // SELECTED FILTER DISPLAY VALUES

    const selectedLabels: Partial<
        Record<ServiceFilterKey, string>
    > = {
        account:
            accounts.find(
                option => option.value === filters.account,
            )?.label || filters.account,

        organization:
            organizations.find(
                option => option.value === filters.organization,
            )?.label || filters.organization,

        project:
            projects.find(
                option => option.value === filters.project,
            )?.label || filters.project,

        serviceType:
            getServiceTypeConfig(filters.serviceType).label,

        state: filters.state,

        cloud: filters.cloud,

        plan: filters.plan,
    };


    // ACTIVE FILTERS

    const activeFilters = (
        Object.entries(filters) as [ServiceFilterKey, string][]
    ).filter(([key, value]) =>
        key !== "search" && Boolean(value),
    );


    const advancedFilterCount = [
        filters.serviceType,
        filters.state,
        filters.cloud,
        filters.plan,
    ].filter(Boolean).length;


    return (
        <div className="space-y-2.5 rounded-lg border bg-card p-3">

            {/* PRIMARY FILTERS */}

            <div
                className="
                    grid grid-cols-1 gap-2
                    sm:grid-cols-2
                    xl:grid-cols-[minmax(180px,1.5fr)_repeat(3,minmax(0,1fr))_auto]
                "
            >

                {/* SEARCH */}

                <div className="relative min-w-0">

                    <Search
                        className="
                            pointer-events-none absolute
                            left-2.5 top-1/2 size-3.5
                            -translate-y-1/2
                            text-muted-foreground
                        "
                    />

                    <Input
                        value={filters.search}
                        placeholder="Search services..."
                        aria-label="Search services"
                        className="h-8 pl-8 pr-8 text-xs"
                        onChange={event =>
                            onChange("search", event.target.value)
                        }
                    />

                    {filters.search && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            className="
                                absolute right-2.5 top-1/2
                                -translate-y-1/2
                                text-muted-foreground
                                hover:text-foreground
                            "
                            onClick={() => onChange("search", "")}
                        >
                            <X className="size-3.5" />
                        </button>
                    )}

                </div>


                {/* ACCOUNT */}

                <FilterSelect
                    label="All Accounts"
                    icon={Users}
                    value={filters.account}
                    options={accounts}
                    disabled={loading || accountsUnavailable}
                    onChange={value =>
                        onChange("account", value)
                    }
                />


                {/* ORGANIZATION */}

                <FilterSelect
                    label="All Organizations"
                    icon={Building2}
                    value={filters.organization}
                    options={organizations}
                    disabled={loading}
                    onChange={value =>
                        onChange("organization", value)
                    }
                />


                {/* PROJECT */}

                <FilterSelect
                    label="All Projects"
                    icon={FolderKanban}
                    value={filters.project}
                    options={projects}
                    disabled={loading}
                    onChange={value =>
                        onChange("project", value)
                    }
                />


                {/* ADVANCED FILTER TOGGLE */}

                <Button
                    variant="outline"
                    size="sm"
                    className={`
                        h-8 gap-1.5 text-xs
                        ${showAdvanced ? "bg-muted" : ""}
                    `}
                    aria-expanded={showAdvanced}
                    onClick={() =>
                        setShowAdvanced(previous => !previous)
                    }
                >
                    <SlidersHorizontal className="size-3.5" />

                    More Filters

                    {advancedFilterCount > 0 && (
                        <span
                            className="
                                rounded bg-muted
                                px-1.5 py-0.5
                                text-[10px] font-semibold
                            "
                        >
                            {advancedFilterCount}
                        </span>
                    )}

                    <ChevronDown
                        className={`
                            size-3.5 transition-transform
                            ${showAdvanced ? "rotate-180" : ""}
                        `}
                    />
                </Button>

            </div>


            {/* ADVANCED FILTERS */}

            {showAdvanced && (
                <div
                    className="
                        grid grid-cols-1 gap-2
                        border-t pt-2.5
                        sm:grid-cols-2 xl:grid-cols-4
                    "
                >

                    <FilterSelect
                        label="All Service Types"
                        icon={Database}
                        value={filters.serviceType}
                        options={typeOptions}
                        disabled={loading}
                        onChange={value =>
                            onChange("serviceType", value)
                        }
                    />

                    <FilterSelect
                        label="All States"
                        icon={Activity}
                        value={filters.state}
                        options={toOptions(states)}
                        disabled={loading}
                        onChange={value =>
                            onChange("state", value)
                        }
                    />

                    <FilterSelect
                        label="All Clouds"
                        icon={Cloud}
                        value={filters.cloud}
                        options={toOptions(clouds)}
                        disabled={loading}
                        onChange={value =>
                            onChange("cloud", value)
                        }
                    />

                    <FilterSelect
                        label="All Plans"
                        icon={Layers3}
                        value={filters.plan}
                        options={toOptions(plans)}
                        disabled={loading}
                        onChange={value =>
                            onChange("plan", value)
                        }
                    />

                </div>
            )}


            {/* ACTIVE FILTER BADGES */}

            {activeFilters.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">

                    {activeFilters.map(([key, value]) => (
                        <ActiveFilterBadge
                            key={key}
                            label={FILTER_LABELS[key]}
                            value={selectedLabels[key] || value}
                            onRemove={() => onChange(key, "")}
                        />
                    ))}

                </div>
            )}


            {/* RESULTS SUMMARY */}

            <div
                className="
                    flex flex-wrap items-center
                    justify-between gap-2 border-t pt-2
                "
            >

                <div className="flex flex-wrap items-center gap-2">

                    <p
                        className="text-xs text-muted-foreground"
                        aria-live="polite"
                    >
                        {loading ? (
                            "Loading services..."
                        ) : (
                            <>
                                Showing{" "}

                                <span className="font-semibold text-foreground">
                                    {filteredCount}
                                </span>

                                {" "}of{" "}

                                <span className="font-semibold text-foreground">
                                    {totalCount}
                                </span>

                                {" "}services
                            </>
                        )}
                    </p>

                    {activeFilterCount > 0 && (
                        <span
                            className="
                                rounded bg-muted px-1.5 py-0.5
                                text-[10px] text-muted-foreground
                            "
                        >
                            {activeFilterCount} active filters
                        </span>
                    )}

                </div>


                {hasFilters && (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="
                            h-6 gap-1 px-2 text-xs
                            text-muted-foreground
                            hover:text-foreground
                        "
                        onClick={onReset}
                    >
                        <X className="size-3" />
                        Clear filters
                    </Button>
                )}

            </div>


            {/* ACCOUNT FILTER AVAILABILITY */}

            {accountsUnavailable && (
                <p className="text-xs text-muted-foreground">
                    Account filtering is temporarily unavailable.
                    Refresh if this persists.
                </p>
            )}

        </div>
    );
}