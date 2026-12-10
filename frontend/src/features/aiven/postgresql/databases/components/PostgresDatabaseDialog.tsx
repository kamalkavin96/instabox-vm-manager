import {
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

import { Database, Loader2 } from "lucide-react";
import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    useCreateAivenPostgresDatabaseMutation,
    useSyncAivenPostgresDatabasesMutation,
} from "../../services/aivenPostgresApi";

import {
    isValidPostgresDatabaseName,
} from "../../utils/aivenPostgres.utils";

import {
    getAivenErrorMessage,
} from "../../../utils/aivenError.utils";

import type {
    AivenPostgresDatabaseCreateRequest,
} from "../../types/aivenPostgres.types";


interface PostgresDatabaseDialogProps {

    open: boolean;

    serviceId: number;

    credentialId: number;

    onClose: () => void;
}


export function PostgresDatabaseDialog(
    props: PostgresDatabaseDialogProps,
) {

    if (!props.open) return null;

    return (
        <DatabaseForm
            key={`${props.serviceId}:${props.credentialId}`}
            {...props}
        />
    );
}


function DatabaseForm({
    open,
    serviceId,
    credentialId,
    onClose,
}: PostgresDatabaseDialogProps) {

    const formId = useId();

    const submitting = useRef(false);

    const [databaseName, setDatabaseName] =
        useState("");

    const [lcCollate, setLcCollate] =
        useState("");

    const [lcCtype, setLcCtype] =
        useState("");

    const [error, setError] =
        useState<string | null>(null);


    const [
        createDatabase,
        { isLoading: isCreating },
    ] = useCreateAivenPostgresDatabaseMutation();

    const [
        syncDatabases,
        { isLoading: isSyncing },
    ] = useSyncAivenPostgresDatabasesMutation();

    const isLoading = isCreating || isSyncing;


    const valid =
        isValidPostgresDatabaseName(databaseName) &&
        lcCollate.trim().length <= 128 &&
        lcCtype.trim().length <= 128;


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


        const request: AivenPostgresDatabaseCreateRequest = {

            database: databaseName.trim(),

            ...(lcCollate.trim() && {
                lc_collate: lcCollate.trim(),
            }),

            ...(lcCtype.trim() && {
                lc_ctype: lcCtype.trim(),
            }),

        };


        try {

            await createDatabase({

                credentialId,

                serviceId,

                request,

            }).unwrap();

            toast.success("Database created successfully");

            try {

                await syncDatabases({

                    credentialId,

                    serviceId,

                }).unwrap();

            } catch {

                toast.warning(
                    "Database created, but synchronization failed. Use Sync Databases to refresh the inventory.",
                );

            }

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
            title="Create PostgreSQL Database"
            description="Create a logical database in this service."
            icon={<Database className="size-5" />}
            busy={isLoading}
            width={560}
            height={560}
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
                        disabled={!valid || isLoading}
                    >

                        {isLoading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        {isLoading
                            ? "Creating..."
                            : "Create Database"}

                    </Button>

                </div>

            }
        >

            <form
                id={formId}
                onSubmit={handleSubmit}
                className="space-y-5"
            >

                <fieldset
                    disabled={isLoading}
                    className="space-y-4"
                >

                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-name`}>
                            Database Name *
                        </Label>

                        <Input
                            id={`${formId}-name`}
                            value={databaseName}
                            maxLength={40}
                            required
                            autoComplete="off"
                            placeholder="application_db"
                            onChange={(event) => {

                                setDatabaseName(
                                    event.target.value,
                                );

                                setError(null);

                            }}
                        />

                        <p className="text-xs text-muted-foreground">
                            Maximum 40 characters.
                        </p>

                    </div>


                    <div className="rounded-lg border p-4 space-y-4">

                        <div>

                            <h3 className="text-sm font-medium">
                                Locale Configuration
                            </h3>

                            <p className="text-xs text-muted-foreground">
                                Optional. Leave blank to use provider defaults.
                            </p>

                        </div>


                        <div className="space-y-2">

                            <Label htmlFor={`${formId}-collate`}>
                                LC_COLLATE
                            </Label>

                            <Input
                                id={`${formId}-collate`}
                                value={lcCollate}
                                maxLength={128}
                                placeholder="en_US.UTF-8"
                                onChange={(event) =>
                                    setLcCollate(event.target.value)
                                }
                            />

                            <p className="text-xs text-muted-foreground">
                                Controls string sorting and comparison.
                            </p>

                        </div>


                        <div className="space-y-2">

                            <Label htmlFor={`${formId}-ctype`}>
                                LC_CTYPE
                            </Label>

                            <Input
                                id={`${formId}-ctype`}
                                value={lcCtype}
                                maxLength={128}
                                placeholder="en_US.UTF-8"
                                onChange={(event) =>
                                    setLcCtype(event.target.value)
                                }
                            />

                            <p className="text-xs text-muted-foreground">
                                Controls character classification.
                            </p>

                        </div>

                    </div>

                </fieldset>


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