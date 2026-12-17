import {
    MoreHorizontal,
    Pencil,
    Trash2,
    Star,
    Activity,
    Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type {
    AtlasConnectionResponse,
} from "../types/atlasConnection.types";

export interface AtlasConnectionActionsProps {
    connection: AtlasConnectionResponse;
    disabled?: boolean;
    isTesting?: boolean;
    isDeleting?: boolean;
    isSettingDefault?: boolean;
    onEdit?: (connection: AtlasConnectionResponse) => void;
    onDelete?: (connection: AtlasConnectionResponse) => void;
    onTest?: (connection: AtlasConnectionResponse) => void;
    onSetDefault?: (
        connection: AtlasConnectionResponse
    ) => void;
}

export default function AtlasConnectionActions({
    connection,
    disabled = false,
    isTesting = false,
    isDeleting = false,
    isSettingDefault = false,
    onEdit,
    onDelete,
    onTest,
    onSetDefault,
}: AtlasConnectionActionsProps) {

    const isBusy =
        isTesting
        || isDeleting
        || isSettingDefault
        || connection.connectionStatus === "TESTING";

    return (
        <DropdownMenu>

            <DropdownMenuTrigger asChild>

                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={
                        `Actions for ${connection.connectionName}`
                    }
                    disabled={disabled || isBusy}
                >

                    {isBusy ? (

                        <Loader2 className="size-4 animate-spin" />

                    ) : (

                        <MoreHorizontal className="size-4" />

                    )}

                </Button>

            </DropdownMenuTrigger>

            <DropdownMenuContent
                align="end"
                className="w-52"
            >

                <DropdownMenuItem
                    disabled={!onEdit}
                    onSelect={() => onEdit?.(connection)}
                >

                    <Pencil className="mr-2 size-4" />

                    Edit Connection

                </DropdownMenuItem>

                <DropdownMenuItem
                    disabled={!onTest}
                    onSelect={() => onTest?.(connection)}
                >

                    <Activity className="mr-2 size-4" />

                    Test Connection

                </DropdownMenuItem>

                <DropdownMenuItem
                    disabled={
                        !onSetDefault
                        || connection.defaultConnection
                    }
                    onSelect={() =>
                        onSetDefault?.(connection)
                    }
                >

                    <Star className="mr-2 size-4" />

                    {
                        connection.defaultConnection
                            ? "Default Connection"
                            : "Set as Default"
                    }

                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                    disabled={!onDelete}
                    className="text-destructive focus:text-destructive"
                    onSelect={() => onDelete?.(connection)}
                >

                    <Trash2 className="mr-2 size-4" />

                    Delete Connection

                </DropdownMenuItem>

            </DropdownMenuContent>

        </DropdownMenu>
    );
}
