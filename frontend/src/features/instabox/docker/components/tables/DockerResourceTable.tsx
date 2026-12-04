import type { ReactNode } from "react";
import { Container, type LucideIcon } from "lucide-react";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface DockerTableColumn<T> {
    key: string;
    label: string;
    icon?: LucideIcon;
    className?: string;
    render: (item: T) => ReactNode;
}

interface Props<T> {
    items: T[];
    columns: DockerTableColumn<T>[];
    loading?: boolean;
    resourceName: string;
    hasActiveFilters?: boolean;
    getRowKey: (item: T, index: number) => string;
}

export default function DockerResourceTable<T>({
    items,
    columns,
    loading = false,
    resourceName,
    hasActiveFilters = false,
    getRowKey,
}: Readonly<Props<T>>) {
    return (
        <div className="min-h-0 min-w-0 flex-1 overflow-auto rounded-md border border-border bg-card">
            <Table className="text-xs">
                <TableHeader className="sticky top-0 z-10 bg-muted">
                    <TableRow className="hover:bg-muted">
                        {columns.map((column) => {
                            const Icon = column.icon;

                            return (
                                <TableHead
                                    key={column.key}
                                    className={cn(
                                        "h-10 whitespace-nowrap text-xs font-semibold",
                                        column.className
                                    )}
                                >
                                    <div className="flex items-center gap-1.5">
                                        {Icon && (
                                            <Icon className="size-3.5 text-muted-foreground" />
                                        )}

                                        {column.label}
                                    </div>
                                </TableHead>
                            );
                        })}
                    </TableRow>
                </TableHeader>

                <TableBody>
                    {loading && Array.from(
                        { length: 7 },
                        (_, index) => (
                            <TableRow key={index}>
                                {columns.map((column) => (
                                    <TableCell key={column.key}>
                                        <Skeleton className="h-8 w-full" />
                                    </TableCell>
                                ))}
                            </TableRow>
                        )
                    )}

                    {!loading && items.map((item, index) => (
                        <TableRow
                            key={getRowKey(item, index)}
                            className="hover:bg-muted/40"
                        >
                            {columns.map((column) => (
                                <TableCell
                                    key={column.key}
                                    className="py-2"
                                >
                                    {column.render(item)}
                                </TableCell>
                            ))}
                        </TableRow>
                    ))}

                    {!loading && items.length === 0 && (
                        <TableRow className="hover:bg-transparent">
                            <TableCell colSpan={columns.length}>
                                <div className="flex min-h-56 flex-col items-center justify-center gap-2">
                                    <div className="flex size-12 items-center justify-center rounded-lg bg-muted">
                                        <Container className="size-6 text-muted-foreground" />
                                    </div>

                                    <h3 className="text-sm font-semibold">
                                        No {resourceName} found
                                    </h3>

                                    <p className="text-xs text-muted-foreground">
                                        {hasActiveFilters
                                            ? "No resources match the selected filters."
                                            : "No Docker resources are available. Try synchronizing Docker."}
                                    </p>
                                </div>
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
}