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
    useDeleteAivenPostgresPoolMutation,
} from "../../services/aivenPostgresApi";

import {
    getAivenErrorMessage,
} from "../../../utils/aivenError.utils";

import type {
    AivenPostgresPool,
} from "../../types/aivenPostgres.types";


interface PostgresPoolDeleteDialogProps {

    pool: AivenPostgresPool;

    credentialId: number;

    onClose: () => void;
}


export function PostgresPoolDeleteDialog({
    pool,
    credentialId,
    onClose,
}: PostgresPoolDeleteDialogProps) {

    const formId = useId();

    const submitting = useRef(false);

    const [confirmation, setConfirmation] =
        useState("");

    const [error, setError] =
        useState<string | null>(null);


    const [
        deletePool,
        { isLoading },
    ] = useDeleteAivenPostgresPoolMutation();


    const valid =

        pool.present &&

        confirmation === pool.poolName;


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

            await deletePool({

                credentialId,

                serviceId: pool.serviceId,

                poolName: pool.poolName,

                confirmation,

            }).unwrap();


            toast.success(
                "Connection pool deleted",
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
            title="Delete Connection Pool"
            description={pool.poolName}
            icon={<Trash2 className="size-5 text-destructive" />}
            busy={isLoading}
            width={540}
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

                        {isLoading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        Delete Pool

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
                            Connection interruption
                        </p>

                        <p className="text-sm">

                            Applications using this connection
                            pool may lose connectivity.
                            Deleting the pool does not delete
                            the underlying database.

                        </p>

                    </div>

                </div>


                <div className="rounded-md border p-3 text-sm">

                    <p className="text-muted-foreground">
                        Database
                    </p>

                    <p className="font-medium">
                        {pool.databaseName}
                    </p>

                </div>


                <div className="space-y-2">

                    <Label htmlFor={`${formId}-confirmation`}>
                        Type the pool name to confirm
                    </Label>

                    <div className="break-all rounded-md border bg-muted p-3 font-mono text-sm">
                        {pool.poolName}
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