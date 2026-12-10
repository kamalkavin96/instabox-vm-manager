import {
    MoreHorizontal,
    KeyRound,
    Trash2,
    ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import {
    isProtectedPostgresUser,
} from "../../utils/aivenPostgres.utils";

import type {
    AivenPostgresUser,
} from "../../types/aivenPostgres.types";


interface PostgresUserActionsProps {

    user: AivenPostgresUser;

    credentialId: number | null;

    disabled?: boolean;

    onResetPassword: (
        user: AivenPostgresUser,
    ) => void;

    onDelete: (
        user: AivenPostgresUser,
    ) => void;
}


export function PostgresUserActions({
    user,
    credentialId,
    disabled = false,
    onResetPassword,
    onDelete,
}: PostgresUserActionsProps) {

    const protectedUser =
        isProtectedPostgresUser(user.username);


    const canManage =

        credentialId !== null &&

        user.present &&

        !protectedUser &&

        !disabled;


    return (
        <DropdownMenu>

            <DropdownMenuTrigger asChild>

                <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Actions for ${user.username}`}
                >

                    <MoreHorizontal className="size-4" />

                </Button>

            </DropdownMenuTrigger>


            <DropdownMenuContent
                align="end"
                className="w-52"
            >

                {protectedUser && (

                    <>

                        <DropdownMenuItem disabled>

                            <ShieldCheck className="size-4" />

                            Protected User

                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                    </>

                )}


                <DropdownMenuItem
                    disabled={!canManage}
                    onSelect={() =>
                        onResetPassword(user)
                    }
                >

                    <KeyRound className="size-4" />

                    Reset Password

                </DropdownMenuItem>


                <DropdownMenuSeparator />


                <DropdownMenuItem
                    disabled={!canManage}
                    className="text-destructive focus:text-destructive"
                    onSelect={() => onDelete(user)}
                >

                    <Trash2 className="size-4" />

                    Delete User

                </DropdownMenuItem>

            </DropdownMenuContent>

        </DropdownMenu>
    );
}