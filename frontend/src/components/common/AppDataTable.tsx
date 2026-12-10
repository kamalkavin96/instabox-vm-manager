import type { ReactNode } from "react";

import {
    Table,
    TableHeader,
    TableBody,
    TableHead,
    TableRow,
    TableCell,
} from "@/components/ui/table";

import { cn } from "@/lib/utils";

import { AppEmptyState } from "./AppEmptyState";
import { AppErrorState } from "./AppErrorState";
import { AppTableSkeleton } from "./AppTableSkeleton";


export interface AppTableColumn<T> {
    id: string;
    header: ReactNode;
    cell: (row: T) => ReactNode;
    className?: string;
    headerClassName?: string;
    align?: "left" | "center" | "right";
}


interface AppDataTableProps<T> {
    data: readonly T[];
    columns: readonly AppTableColumn<T>[];
    getRowId: (row: T) => string | number;
    rowActions?: (row: T) => ReactNode;
    isLoading?: boolean;
    isFetching?: boolean;
    error?: {
        title?: string;
        message: string;
        retryable?: boolean;
    } | null;
    onRetry?: () => void;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyActions?: ReactNode;
    className?: string;
}


const ALIGNMENT = {
    left: "text-left",
    center: "text-center",
    right: "text-right",
};


export function AppDataTable<T>({
    data,
    columns,
    getRowId,
    rowActions,
    isLoading = false,
    isFetching = false,
    error,
    onRetry,
    emptyTitle = "No records found",
    emptyDescription,
    emptyActions,
    className,
}: AppDataTableProps<T>) {

    const columnCount =
        columns.length + (rowActions ? 1 : 0);

    if ((isLoading || isFetching) && data.length === 0) {
        return (
            <AppTableSkeleton
                columns={columnCount}
                rows={5}
            />
        );
    }

    if (error && data.length === 0) {
        return (
            <AppErrorState
                title={error.title}
                description={error.message}
                onRetry={
                    error.retryable ? onRetry : undefined
                }
                isRetrying={isFetching}
            />
        );
    }

    return (
        <div
            aria-busy={isFetching}
            className={cn(
                "overflow-hidden rounded-lg border bg-card",
                className,
            )}
        >
            {isFetching && (
                <div
                    role="status"
                    className="border-b bg-muted/30 px-3 py-1 text-xs text-muted-foreground"
                >
                    Refreshing...
                </div>
            )}

            {error && data.length > 0 && (
                <div
                    role="alert"
                    className="border-b px-3 py-2 text-xs text-destructive"
                >
                    {error.message}
                </div>
            )}

            <Table>
                <TableHeader className="bg-muted/40">
                    <TableRow>
                        {columns.map((column) => (
                            <TableHead
                                key={column.id}
                                className={cn(
                                    "px-3",
                                    ALIGNMENT[column.align ?? "left"],
                                    column.headerClassName,
                                )}
                            >
                                {column.header}
                            </TableHead>
                        ))}

                        {rowActions && (
                            <TableHead className="w-24 text-right">
                                Actions
                            </TableHead>
                        )}
                    </TableRow>
                </TableHeader>

                <TableBody>
                    {data.length === 0 ? (
                        <TableRow>
                            <TableCell
                                colSpan={Math.max(1, columnCount)}
                            >
                                <AppEmptyState
                                    title={emptyTitle}
                                    description={emptyDescription}
                                    actions={emptyActions}
                                />
                            </TableCell>
                        </TableRow>
                    ) : (
                        data.map((row) => (
                            <TableRow key={getRowId(row)}>
                                {columns.map((column) => (
                                    <TableCell
                                        key={column.id}
                                        className={cn(
                                            "px-3 py-2.5",
                                            ALIGNMENT[column.align ?? "left"],
                                            column.className,
                                        )}
                                    >
                                        {column.cell(row)}
                                    </TableCell>
                                ))}

                                {rowActions && (
                                    <TableCell>
                                        <div className="flex justify-end gap-1">
                                            {rowActions(row)}
                                        </div>
                                    </TableCell>
                                )}
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>
        </div>
    );
}