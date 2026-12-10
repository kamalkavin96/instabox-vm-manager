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
    useDeleteAivenPostgresDatabaseMutation,
} from "../../services/aivenPostgresApi";

import {
    matchesPostgresConfirmation,
} from "../../utils/aivenPostgres.utils";

import {
    getAivenErrorMessage,
} from "../../../utils/aivenError.utils";

import type {
    AivenPostgresDatabase,
} from "../../types/aivenPostgres.types";


interface PostgresDatabaseDeleteDialogProps {

    open: boolean;

    credentialId: number;

    database: AivenPostgresDatabase;

    onClose: () => void;
}


export function PostgresDatabaseDeleteDialog(
    props: PostgresDatabaseDeleteDialogProps,
) {

    if (!props.open) return null;

    return (
        <DeleteDatabaseForm
            key={`${props.credentialId}:${props.database.id}`}
            {...props}
        />
    );
}


function DeleteDatabaseForm({
    open,
    credentialId,
    database,
    onClose,
}: PostgresDatabaseDeleteDialogProps) {

    const formId = useId();

    const submitting = useRef(false);

    const [confirmation, setConfirmation] =
        useState("");

    const [error, setError] =
        useState<string | null>(null);


    const [
        deleteDatabase,
        { isLoading },
    ] = useDeleteAivenPostgresDatabaseMutation();


    const valid =
        database.present &&
        matchesPostgresConfirmation(
            database.databaseName,
            confirmation,
        );


    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();

        if (
            !valid ||
            isLoading ||
            submitting.current
        ) return;

        submitting.current = true;

        setError(null);


        try {

            await deleteDatabase({

                credentialId,

                serviceId: database.serviceId,

                databaseName: database.databaseName,

                confirmation,

            }).unwrap();

            toast.success("Database deleted successfully");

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
            open={open}
            onClose={onClose}
            title="Delete PostgreSQL Database"
            description={database.databaseName}
            icon={<Trash2 className="size-5 text-destructive" />}
            busy={isLoading}
            width={520}
            height={480}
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

                        {isLoading
                            ? <Loader2 className="size-4 animate-spin" />
                            : <Trash2 className="size-4" />}

                        {isLoading
                            ? "Deleting..."
                            : "Delete Database"}

                    </Button>

                </div>

            }
        >

            <form
                id={formId}
                onSubmit={handleSubmit}
                className="space-y-4"
            >

                <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">

                    <AlertTriangle className="size-5 shrink-0 text-destructive" />

                    <div className="space-y-1">

                        <p className="text-sm font-semibold text-destructive">
                            Permanent data loss
                        </p>

                        <p className="text-sm">
                            Deleting this database removes its data.
                            Connected applications may stop working.
                            Verify your backups before continuing.
                        </p>

                    </div>

                </div>


                <div className="rounded-md border bg-muted/30 p-3 text-sm">

                    <p className="text-muted-foreground">
                        PostgreSQL Service
                    </p>

                    <p className="break-all font-medium">
                        {database.serviceName}
                    </p>

                </div>


                <div className="space-y-2">

                    <Label htmlFor={`${formId}-confirmation`}>
                        Type the database name to confirm
                    </Label>

                    <div className="break-all rounded-md border bg-muted px-3 py-2 font-mono text-sm">
                        {database.databaseName}
                    </div>

                    <Input
                        id={`${formId}-confirmation`}
                        value={confirmation}
                        disabled={isLoading}
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="Enter exact database name"
                        onChange={(event) => {

                            setConfirmation(
                                event.target.value,
                            );

                            setError(null);

                        }}
                    />

                </div>


                {error && (

                    <div
                        role="alert"
                        className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                    >
                        {error}
                    </div>

                )}

            </form>

        </AppModal>
    );
}