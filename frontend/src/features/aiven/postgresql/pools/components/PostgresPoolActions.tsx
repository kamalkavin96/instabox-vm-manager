import {
    MoreHorizontal,
    Eye,
    Pencil,
    Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import type {
    AivenPostgresPool,
} from "../../types/aivenPostgres.types";


interface PostgresPoolActionsProps {

    pool: AivenPostgresPool;

    credentialId: number | null;

    disabled?: boolean;

    onView: (pool: AivenPostgresPool) => void;

    onEdit: (pool: AivenPostgresPool) => void;

    onDelete: (pool: AivenPostgresPool) => void;
}


export function PostgresPoolActions({
    pool,
    credentialId,
    disabled = false,
    onView,
    onEdit,
    onDelete,
}: PostgresPoolActionsProps) {

    const canManage =

        credentialId !== null &&

        pool.present &&

        !disabled;


    return (
        <DropdownMenu>

            <DropdownMenuTrigger asChild>

                <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Actions for ${pool.poolName}`}
                >

                    <MoreHorizontal className="size-4" />

                </Button>

            </DropdownMenuTrigger>


            <DropdownMenuContent
                align="end"
                className="w-48"
            >

                <DropdownMenuItem
                    onSelect={() => onView(pool)}
                >

                    <Eye className="size-4" />

                    View Details

                </DropdownMenuItem>


                <DropdownMenuItem
                    disabled={!canManage}
                    onSelect={() => onEdit(pool)}
                >

                    <Pencil className="size-4" />

                    Edit Pool

                </DropdownMenuItem>


                <DropdownMenuSeparator />


                <DropdownMenuItem
                    disabled={!canManage}
                    className="text-destructive focus:text-destructive"
                    onSelect={() => onDelete(pool)}
                >

                    <Trash2 className="size-4" />

                    Delete Pool

                </DropdownMenuItem>

            </DropdownMenuContent>

        </DropdownMenu>
    );
}