import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";


interface AppTablePaginationProps {
    page: number;
    pageSize: number;
    totalItems: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
    pageSizeOptions?: readonly number[];
}


export function AppTablePagination({
    page,
    pageSize,
    totalItems,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = [10, 20, 50, 100],
}: AppTablePaginationProps) {

    const safePageSize =
        Number.isSafeInteger(pageSize) && pageSize > 0
            ? pageSize
            : 10;

    const safeTotal =
        Number.isSafeInteger(totalItems) && totalItems >= 0
            ? totalItems
            : 0;

    const pageCount = Math.max(
        1,
        Math.ceil(safeTotal / safePageSize),
    );

    const currentPage = Math.min(
        pageCount,
        Math.max(
            1,
            Number.isSafeInteger(page) ? page : 1,
        ),
    );

    const start = safeTotal === 0
        ? 0
        : (currentPage - 1) * safePageSize + 1;

    const end = Math.min(
        currentPage * safePageSize,
        safeTotal,
    );

    const sizes = Array.from(
        new Set([...pageSizeOptions, safePageSize]),
    )
        .filter((size) =>
            Number.isSafeInteger(size) && size > 0
        )
        .sort((a, b) => a - b);

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 py-2">
            <p className="text-xs text-muted-foreground">
                Showing {start}–{end} of {safeTotal} records
            </p>

            <div className="flex flex-wrap items-center gap-2">
                {onPageSizeChange && (
                    <label className="flex items-center gap-2 text-xs">
                        Rows per page

                        <select
                            value={safePageSize}
                            onChange={(event) =>
                                onPageSizeChange(
                                    Number(event.target.value),
                                )
                            }
                            className="h-8 rounded-md border bg-background px-2"
                        >
                            {sizes.map((size) => (
                                <option key={size} value={size}>
                                    {size}
                                </option>
                            ))}
                        </select>
                    </label>
                )}

                <span className="px-2 text-xs">
                    Page {currentPage} of {pageCount}
                </span>

                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="First page"
                    disabled={currentPage <= 1}
                    onClick={() => onPageChange(1)}
                >
                    <ChevronsLeft className="size-4" />
                </Button>

                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Previous page"
                    disabled={currentPage <= 1}
                    onClick={() =>
                        onPageChange(currentPage - 1)
                    }
                >
                    <ChevronLeft className="size-4" />
                </Button>

                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Next page"
                    disabled={currentPage >= pageCount}
                    onClick={() =>
                        onPageChange(currentPage + 1)
                    }
                >
                    <ChevronRight className="size-4" />
                </Button>

                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Last page"
                    disabled={currentPage >= pageCount}
                    onClick={() => onPageChange(pageCount)}
                >
                    <ChevronsRight className="size-4" />
                </Button>
            </div>
        </div>
    );
}