import {
    Building2,
    Server,
    CalendarDays,
    Clock3,
    MoreHorizontal,
    Settings2,
    ArrowUpRight,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { Organization } from "../types/organization.types";

import {
    formatOrganizationDate,
} from "../utils/organization.utils";

import OrganizationNameCell from "./OrganizationNameCell";

interface OrganizationTableProps {
    organizations: Organization[];
    loading?: boolean;
}

const COLUMNS = [

    {
        key: "organization",
        label: "Organization",
        icon: Building2,
        className: "min-w-[320px]",
    },

    {
        key: "machines",
        label: "Machines",
        icon: Server,
        className: "min-w-[120px]",
    },

    {
        key: "created",
        label: "Created",
        icon: CalendarDays,
        className: "min-w-[140px]",
    },

    {
        key: "updated",
        label: "Updated",
        icon: Clock3,
        className: "min-w-[140px]",
    },

];

const COLUMN_COUNT = COLUMNS.length + 1;

const EMPTY_ORGANIZATIONS: Organization[] = [];

export default function OrganizationTable({

    organizations = EMPTY_ORGANIZATIONS,

    loading = false,

}: Readonly<OrganizationTableProps>) {

    const navigate = useNavigate();

    const organizationList = Array.isArray(organizations)
        ? organizations
        : EMPTY_ORGANIZATIONS;

    const openOrganization = (id: number) => {

        navigate(`/instabox/organizations/${id}`);

    };

    return (

        <div className="
            min-w-0 overflow-hidden
            rounded-md border border-border
            bg-card
        ">

            <Table>

                {/* Table Header */}

                <TableHeader className="bg-muted/50">

                    <TableRow className="hover:bg-transparent">

                        {COLUMNS.map((column) => {

                            const Icon = column.icon;

                            return (

                                <TableHead
                                    key={column.key}
                                    className={column.className}
                                >

                                    <div className="
                                        flex items-center gap-2
                                        text-xs font-semibold
                                    ">

                                        <Icon className="
                                            size-4 shrink-0
                                            text-muted-foreground
                                        " />

                                        {column.label}

                                    </div>

                                </TableHead>

                            );

                        })}

                        <TableHead className="w-12">

                            <span className="sr-only">
                                Actions
                            </span>

                        </TableHead>

                    </TableRow>

                </TableHeader>

                <TableBody>

                    {/* Loading State */}

                    {loading && Array.from(
                        { length: 6 },
                        (_, rowIndex) => (

                            <TableRow key={`loading-${rowIndex}`}>

                                {Array.from(
                                    { length: COLUMN_COUNT },
                                    (_, columnIndex) => (

                                        <TableCell
                                            key={columnIndex}
                                            className="py-3"
                                        >

                                            <Skeleton className="h-8 w-full" />

                                        </TableCell>

                                    )
                                )}

                            </TableRow>

                        )
                    )}

                    {/* Empty State */}

                    {!loading &&
                        organizationList.length === 0 && (

                            <TableRow>

                                <TableCell colSpan={COLUMN_COUNT}>

                                    <div className="
                                        flex min-h-64 flex-col
                                        items-center justify-center
                                        gap-3
                                    ">

                                        <div className="
                                            flex size-12
                                            items-center justify-center
                                            rounded-md bg-muted
                                            text-muted-foreground
                                        ">

                                            <Building2 className="size-6" />

                                        </div>

                                        <h3 className="font-semibold">
                                            No organizations found
                                        </h3>

                                        <p className="
                                            text-sm text-muted-foreground
                                        ">

                                            No organizations match the current view.

                                        </p>

                                    </div>

                                </TableCell>

                            </TableRow>

                        )}

                    {/* Organization Rows */}

                    {!loading && organizationList.map(
                        (organization) => (

                            <TableRow
                                key={organization.id}
                                onClick={() =>
                                    openOrganization(organization.id)
                                }
                                className="
                                    cursor-pointer
                                    transition-colors
                                    hover:bg-muted/50
                                "
                            >

                                {/* Organization */}

                                <TableCell className="py-3">

                                    <OrganizationNameCell
                                        organization={organization}
                                    />

                                </TableCell>

                                {/* Machine Count */}

                                <TableCell>

                                    <div className="
                                        inline-flex items-center
                                        gap-2 text-xs
                                    ">

                                        <Server className="
                                            size-3.5
                                            text-muted-foreground
                                        " />

                                        <span className="font-medium">

                                            {organization.machineCount ?? 0}

                                        </span>

                                        <span className="text-muted-foreground">
                                            Machines
                                        </span>

                                    </div>

                                </TableCell>

                                {/* Created Date */}

                                <TableCell>

                                    <div className="
                                        inline-flex items-center
                                        gap-2 whitespace-nowrap text-xs
                                    ">

                                        <CalendarDays className="
                                            size-3.5
                                            text-muted-foreground
                                        " />

                                        {formatOrganizationDate(
                                            organization.createdAt
                                        )}

                                    </div>

                                </TableCell>

                                {/* Updated Date */}

                                <TableCell>

                                    <div className="
                                        inline-flex items-center
                                        gap-2 whitespace-nowrap text-xs
                                    ">

                                        <Clock3 className="
                                            size-3.5
                                            text-muted-foreground
                                        " />

                                        {formatOrganizationDate(
                                            organization.updatedAt
                                        )}

                                    </div>

                                </TableCell>

                                {/* Actions */}

                                <TableCell
                                    className="text-right"
                                    onClick={(event) =>
                                        event.stopPropagation()
                                    }
                                >

                                    <DropdownMenu>

                                        <DropdownMenuTrigger asChild>

                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="
                                                    size-8
                                                    text-muted-foreground
                                                "
                                                aria-label={`Actions for ${organization.organizationName}`}
                                            >

                                                <MoreHorizontal className="size-4" />

                                            </Button>

                                        </DropdownMenuTrigger>

                                        <DropdownMenuContent align="end">

                                            <DropdownMenuItem
                                                onClick={() =>
                                                    openOrganization(
                                                        organization.id
                                                    )
                                                }
                                            >

                                                <Settings2 className="size-4" />

                                                Manage Organization

                                            </DropdownMenuItem>

                                            <DropdownMenuItem
                                                onClick={() =>
                                                    navigate(
                                                        `/instabox/machines?organizationId=${encodeURIComponent(
                                                            organization.organizationId
                                                        )}`
                                                    )
                                                }
                                            >

                                                <ArrowUpRight className="size-4" />

                                                View Machines

                                            </DropdownMenuItem>

                                        </DropdownMenuContent>

                                    </DropdownMenu>

                                </TableCell>

                            </TableRow>

                        )
                    )}

                </TableBody>

            </Table>

        </div>

    );

}