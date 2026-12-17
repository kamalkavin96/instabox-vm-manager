import {
    Eye,
    MoreHorizontal,
    RefreshCw,
    Trash2,
    Loader2,
} from "lucide-react";

import {
    Button,
} from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";


interface AtlasResourceActionsProps {

    onView?: () => void;

    onSync?: () => void | Promise<void>;

    onDelete?: () => void;

    isSyncing?: boolean;

    isDeleting?: boolean;

    syncDisabled?: boolean;

    deleteDisabled?: boolean;

    disabled?: boolean;

}


export default function AtlasResourceActions({

    onView,

    onSync,

    onDelete,

    isSyncing = false,

    isDeleting = false,

    syncDisabled = false,

    deleteDisabled = false,

    disabled = false,

}: AtlasResourceActionsProps) {

    return (

        <DropdownMenu>

            <DropdownMenuTrigger asChild>

                <Button

                    type="button"

                    variant="ghost"

                    size="icon"

                    className="size-8"

                    disabled={disabled}

                    aria-label="Resource actions"

                    onClick={(event) => event.stopPropagation()}

                >

                    <MoreHorizontal className="size-4" />

                </Button>

            </DropdownMenuTrigger>

            <DropdownMenuContent

                align="end"

                className="w-48"

                onClick={(event) => event.stopPropagation()}

            >

                {onView && (

                    <DropdownMenuItem onSelect={onView}>

                        <Eye className="mr-2 size-4" />

                        View Details

                    </DropdownMenuItem>

                )}

                {onSync && (

                    <DropdownMenuItem

                        disabled={
                            syncDisabled
                            || isSyncing
                            || isDeleting
                        }

                        onSelect={() => void onSync()}

                    >

                        {isSyncing ? (

                            <Loader2 className="mr-2 size-4 animate-spin" />

                        ) : (

                            <RefreshCw className="mr-2 size-4" />

                        )}

                        {isSyncing ? "Syncing..." : "Synchronize"}

                    </DropdownMenuItem>

                )}

                {onDelete && (

                    <>

                        {(onView || onSync) && (

                            <DropdownMenuSeparator />

                        )}

                        <DropdownMenuItem

                            disabled={
                                deleteDisabled
                                || isDeleting
                                || isSyncing
                            }

                            onSelect={onDelete}

                            className="text-destructive focus:text-destructive"

                        >

                            {isDeleting ? (

                                <Loader2 className="mr-2 size-4 animate-spin" />

                            ) : (

                                <Trash2 className="mr-2 size-4" />

                            )}

                            {isDeleting
                                ? "Removing..."
                                : "Remove Locally"}

                        </DropdownMenuItem>

                    </>

                )}

            </DropdownMenuContent>

        </DropdownMenu>

    );

}