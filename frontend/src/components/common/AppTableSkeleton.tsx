import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface AppTableSkeletonProps {
    rows?: number;
    columns?: number;
    showHeader?: boolean;
    className?: string;
}

function normalizeCount(
    value: number,
    fallback: number,
    maximum: number,
): number {

    if (!Number.isFinite(value)) {
        return fallback;
    }

    return Math.min(
        maximum,
        Math.max(1, Math.trunc(value)),
    );
}

export function AppTableSkeleton({
    rows = 5,
    columns = 4,
    showHeader = true,
    className,
}: AppTableSkeletonProps) {

    const rowCount = normalizeCount(rows, 5, 50);
    const columnCount = normalizeCount(columns, 4, 20);

    return (
        <div
            role="status"
            aria-label="Loading table data"
            aria-busy="true"
            className={cn(
                "overflow-hidden rounded-lg border",
                className,
            )}
        >
            <table
                aria-hidden="true"
                className="w-full table-fixed"
            >
                {showHeader && (
                    <thead className="border-b bg-muted/40">
                        <tr>
                            {Array.from(
                                { length: columnCount },
                                (_, index) => (
                                    <th
                                        key={index}
                                        className="px-4 py-3"
                                    >
                                        <Skeleton className="h-4 w-3/4" />
                                    </th>
                                ),
                            )}
                        </tr>
                    </thead>
                )}

                <tbody>
                    {Array.from(
                        { length: rowCount },
                        (_, rowIndex) => (
                            <tr
                                key={rowIndex}
                                className="border-b last:border-b-0"
                            >
                                {Array.from(
                                    { length: columnCount },
                                    (_, columnIndex) => (
                                        <td
                                            key={columnIndex}
                                            className="px-4 py-4"
                                        >
                                            <Skeleton
                                                className={cn(
                                                    "h-4",
                                                    columnIndex === 0
                                                        ? "w-4/5"
                                                        : "w-3/5",
                                                )}
                                            />
                                        </td>
                                    ),
                                )}
                            </tr>
                        ),
                    )}
                </tbody>
            </table>
        </div>
    );
}