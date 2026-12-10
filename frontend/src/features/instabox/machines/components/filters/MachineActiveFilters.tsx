import { X } from "lucide-react";

import type {
    MachineActiveFilter,
    MachineFilterKey,
} from "../../types/machineFilter.types";


interface Props {

    filters: MachineActiveFilter[];

    onRemove: (
        key: MachineFilterKey,
        value: string
    ) => void;
}


export default function MachineActiveFilters({
    filters,
    onRemove,
}: Readonly<Props>) {

    if (filters.length === 0) {
        return null;
    }

    return (

        <div className="
            flex flex-wrap items-center gap-2
        ">

            <span className="
                text-xs text-muted-foreground
            ">

                Active Filters:

            </span>

            {filters.map((filter) => (

                <div
                    key={`${filter.key}:${filter.value}`}
                    className="
                        inline-flex max-w-full items-center
                        gap-1.5 rounded-md
                        border border-primary/20
                        bg-primary/5 px-2 py-1
                        text-xs text-primary
                    "
                >

                    <span className="opacity-70">

                        {filter.category}:

                    </span>

                    <span
                        title={filter.label}
                        className="
                            max-w-48 truncate font-medium
                        "
                    >

                        {filter.label}

                    </span>

                    <button
                        type="button"
                        aria-label={`Remove ${filter.category}: ${filter.label}`}
                        onClick={() =>
                            onRemove(
                                filter.key,
                                filter.value
                            )
                        }
                        className="
                            shrink-0 rounded-sm p-0.5
                            hover:bg-primary/10
                        "
                    >

                        <X className="size-3" />

                    </button>

                </div>

            ))}

        </div>

    );
}