import {
    MoreHorizontal,
    Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

import type {
    AivenPostgresDatabase,
} from "../../types/aivenPostgres.types";


interface PostgresDatabaseActionsProps {

    database: AivenPostgresDatabase;

    credentialId: number | null;

    disabled?: boolean;

    onDelete: (
        database: AivenPostgresDatabase,
    ) => void;
}


export function PostgresDatabaseActions({
    database,
    credentialId,
    disabled = false,
    onDelete,
}: PostgresDatabaseActionsProps) {

    const canDelete =
        credentialId !== null &&
        database.present &&
        !disabled;


    return (
        <DropdownMenu>

            <DropdownMenuTrigger asChild>

                <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Actions for ${database.databaseName}`}
                >

                    <MoreHorizontal className="size-4" />

                </Button>

            </DropdownMenuTrigger>


            <DropdownMenuContent
                align="end"
                className="w-48"
            >

                <DropdownMenuItem
                    disabled={!canDelete}
                    className="text-destructive focus:text-destructive"
                    onSelect={() => onDelete(database)}
                >

                    <Trash2 className="size-4" />

                    Delete Database

                </DropdownMenuItem>

            </DropdownMenuContent>

        </DropdownMenu>
    );
}