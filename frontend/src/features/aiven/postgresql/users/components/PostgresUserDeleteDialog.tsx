import {
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    Trash2,
    AlertTriangle,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    useDeleteAivenPostgresUserMutation,
} from "../../services/aivenPostgresApi";

import {
    isProtectedPostgresUser,
} from "../../utils/aivenPostgres.utils";

import {
    getAivenErrorMessage,
} from "../../../utils/aivenError.utils";

import type {
    AivenPostgresUser,
} from "../../types/aivenPostgres.types";


interface PostgresUserDeleteDialogProps {

    user: AivenPostgresUser;

    credentialId: number;

    onClose: () => void;
}


export function PostgresUserDeleteDialog({
    user,
    credentialId,
    onClose,
}: PostgresUserDeleteDialogProps) {

    const formId = useId();

    const submitting = useRef(false);

    const [confirmation, setConfirmation] =
        useState("");

    const [error, setError] =
        useState<string | null>(null);


    const [
        deleteUser,
        { isLoading },
    ] = useDeleteAivenPostgresUserMutation();


    const valid =

        user.present &&

        !isProtectedPostgresUser(user.username) &&

        confirmation === user.username;


    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();

        if (
            !valid ||
            submitting.current
        ) return;


        submitting.current = true;

        setError(null);


        try {

            await deleteUser({

                credentialId,

                serviceId: user.serviceId,

                username: user.username,

                confirmation,

            }).unwrap();


            toast.success(
                "PostgreSQL user deleted successfully",
            );

            onClose();

        } catch (error) {

            const message =
                getAivenErrorMessage(error);

            setError(message);

            toast.error(message);

        } finally {

            submitting.current = false;

        }
    }


    return (
        <AppModal
            open
            onClose={onClose}
            title="Delete PostgreSQL User"
            description={user.username}
            icon={<Trash2 className="size-5 text-destructive" />}
            busy={isLoading}
            width={520}
            height={440}
            footer={

                <div className="flex justify-end gap-2">

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        form={formId}
                        variant="destructive"
                        disabled={!valid || isLoading}
                    >

                        {isLoading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        Delete User

                    </Button>

                </div>

            }
        >

            <form
                id={formId}
                onSubmit={handleSubmit}
                className="space-y-4"
            >

                <div className="flex items-start gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-4">

                    <AlertTriangle className="size-5 shrink-0 text-destructive" />

                    <div className="space-y-1">

                        <p className="text-sm font-semibold text-destructive">
                            Permanent operation
                        </p>

                        <p className="text-sm">

                            Deleting this user may interrupt
                            applications and connection pools
                            that depend on its credentials.

                        </p>

                    </div>

                </div>


                <div className="space-y-2">

                    <Label htmlFor={`${formId}-confirmation`}>
                        Type the username to confirm
                    </Label>

                    <div className="rounded-md border bg-muted p-3 font-mono text-sm">
                        {user.username}
                    </div>

                    <Input
                        id={`${formId}-confirmation`}
                        value={confirmation}
                        disabled={isLoading}
                        autoComplete="off"
                        spellCheck={false}
                        required
                        onChange={(event) => {

                            setConfirmation(event.target.value);

                            setError(null);

                        }}
                    />

                </div>


                {error && (

                    <p
                        role="alert"
                        className="text-sm text-destructive"
                    >
                        {error}
                    </p>

                )}

            </form>

        </AppModal>
    );
}