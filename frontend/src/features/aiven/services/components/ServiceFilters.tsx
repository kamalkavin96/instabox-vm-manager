import { X } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import type {
    ServiceFilterValues,
    ServiceFilterOption,
} from "../hooks/useServiceFilters";

import {
    getServiceTypeLabel,
} from "../utils/aivenService.utils";

import {
    formatAivenStatus,
} from "../../utils/aivenFormat.utils";


interface FilterSelectProps {
    label: string;
    value: string;
    options: ServiceFilterOption[];
    onChange: (value: string) => void;
}


function FilterSelect({
    label,
    value,
    options,
    onChange,
}: FilterSelectProps) {

    return (
        <Select
            value={value ? `value:${value}` : "all"}
            onValueChange={(selected) =>
                onChange(
                    selected === "all"
                        ? ""
                        : selected.slice(6),
                )
            }
        >

            <SelectTrigger
                className="w-full sm:w-44"
                aria-label={label}
            >
                <SelectValue placeholder={label} />
            </SelectTrigger>

            <SelectContent>

                <SelectItem value="all">
                    {label}
                </SelectItem>

                {options.map((option) => (

                    <SelectItem
                        key={option.value}
                        value={`value:${option.value}`}
                    >
                        {option.label}
                    </SelectItem>

                ))}

            </SelectContent>

        </Select>
    );
}


interface ServiceFiltersProps {

    filters: ServiceFilterValues;

    options: {
        serviceTypes: ServiceFilterOption[];
        states: ServiceFilterOption[];
        organizations: ServiceFilterOption[];
        projects: ServiceFilterOption[];
        clouds: ServiceFilterOption[];
    };

    fixedServiceType?: string;

    hasActiveFilters: boolean;

    onChange: <
        K extends keyof ServiceFilterValues
    >(
        key: K,
        value: ServiceFilterValues[K],
    ) => void;

    onReset: () => void;
}


export function ServiceFilters({
    filters,
    options,
    fixedServiceType,
    hasActiveFilters,
    onChange,
    onReset,
}: ServiceFiltersProps) {

    return (
        <div className="flex flex-wrap items-center gap-2">

            {!fixedServiceType && (

                <FilterSelect
                    label="All Service Types"
                    value={filters.serviceType}
                    options={options.serviceTypes.map(
                        (option) => ({
                            ...option,
                            label: getServiceTypeLabel(
                                option.value,
                            ),
                        }),
                    )}
                    onChange={(value) =>
                        onChange("serviceType", value)
                    }
                />

            )}


            <FilterSelect
                label="All States"
                value={filters.state}
                options={options.states.map(
                    (option) => ({
                        ...option,
                        label: formatAivenStatus(
                            option.value,
                        ),
                    }),
                )}
                onChange={(value) =>
                    onChange("state", value)
                }
            />


            <FilterSelect
                label="All Organizations"
                value={filters.organizationId}
                options={options.organizations}
                onChange={(value) =>
                    onChange("organizationId", value)
                }
            />


            <FilterSelect
                label="All Projects"
                value={filters.projectId}
                options={options.projects}
                onChange={(value) =>
                    onChange("projectId", value)
                }
            />


            <FilterSelect
                label="All Clouds"
                value={filters.cloudName}
                options={options.clouds}
                onChange={(value) =>
                    onChange("cloudName", value)
                }
            />


            {hasActiveFilters && (

                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onReset}
                >
                    <X className="size-4" />

                    Clear Filters
                </Button>

            )}

        </div>
    );
}