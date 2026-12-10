import {
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

import { UserPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useAppDispatch } from "@/store/hooks";

import {
    createAivenPostgresUser,
} from "../../services/aivenPostgresCommands";

import {
    aivenPostgresApi,
    postgresCacheTags,
    useSyncAivenPostgresUsersMutation,
} from "../../services/aivenPostgresApi";

import {
    isValidPostgresUsername,
    isProtectedPostgresUser,
} from "../../utils/aivenPostgres.utils";

import {
    getAivenErrorMessage,
} from "../../../utils/aivenError.utils";

import type {
    AivenPostgresUserCredential,
} from "../../types/aivenPostgres.types";


interface PostgresUserDialogProps {

    open: boolean;

    serviceId: number;

    credentialId: number;

    onClose: () => void;

    onCreated: (
        credential: AivenPostgresUserCredential,
    ) => void;
}


export function PostgresUserDialog(
    props: PostgresUserDialogProps,
) {

    if (!props.open) return null;

    return (
        <UserForm
            key={`${props.serviceId}:${props.credentialId}`}
            {...props}
        />
    );
}


function UserForm({
    open,
    serviceId,
    credentialId,
    onClose,
    onCreated,
}: PostgresUserDialogProps) {

    const dispatch = useAppDispatch();

    const formId = useId();

    const submitting = useRef(false);

    const [username, setUsername] =
        useState("");

    const [replicationAllowed, setReplicationAllowed] =
        useState(false);

    const [busy, setBusy] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);


    const [syncUsers] =
        useSyncAivenPostgresUsersMutation();


    const protectedUser =
        isProtectedPostgresUser(username.trim());


    const valid =

        isValidPostgresUsername(username) &&

        !protectedUser;


    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();

        if (
            !valid ||
            submitting.current
        ) return;


        submitting.current = true;

        setBusy(true);

        setError(null);


        try {

            const credential =
                await createAivenPostgresUser({

                    credentialId,

                    serviceId,

                    request: {

                        username: username.trim(),

                        access_control: {

                            pg_allow_replication:
                                replicationAllowed,

                        },

                    },

                });


            toast.success(
                "PostgreSQL user created successfully",
            );


            try {

                await syncUsers({

                    credentialId,

                    serviceId,

                }).unwrap();

            } catch {

                toast.warning(
                    "User created, but synchronization failed.",
                );

            }


            dispatch(

                aivenPostgresApi.util.invalidateTags([

                    postgresCacheTags.users(serviceId),

                ]),

            );


            // Transfer credentials only through local state.

            onCreated(credential);

        } catch (error) {

            const message =
                getAivenErrorMessage(error);

            setError(message);

            toast.error(message);

        } finally {

            submitting.current = false;

            setBusy(false);

        }
    }


    return (
        <AppModal
            open={open}
            onClose={onClose}
            title="Create PostgreSQL User"
            description="Create a new database user."
            icon={<UserPlus className="size-5" />}
            busy={busy}
            width={560}
            height={460}
            footer={

                <div className="flex justify-end gap-2">

                    <Button
                        variant="outline"
                        disabled={busy}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        form={formId}
                        disabled={!valid || busy}
                    >

                        {busy && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        {busy
                            ? "Creating..."
                            : "Create User"}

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
                    disabled={busy}
                    className="space-y-5"
                >

                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-username`}>
                            Username *
                        </Label>

                        <Input
                            id={`${formId}-username`}
                            value={username}
                            maxLength={64}
                            autoComplete="off"
                            placeholder="application_user"
                            required
                            onChange={(event) => {

                                setUsername(
                                    event.target.value,
                                );

                                setError(null);

                            }}
                        />

                        {protectedUser ? (

                            <p className="text-xs text-destructive">
                                This username is protected.
                            </p>

                        ) : (

                            <p className="text-xs text-muted-foreground">
                                Maximum 64 characters.
                            </p>

                        )}

                    </div>


                    <div className="rounded-lg border p-4 space-y-2">

                        <Label className="flex items-center gap-2">

                            <input
                                type="checkbox"
                                checked={replicationAllowed}
                                className="size-4 accent-primary"
                                onChange={(event) =>
                                    setReplicationAllowed(
                                        event.target.checked,
                                    )
                                }
                            />

                            Allow Replication

                        </Label>

                        <p className="text-xs text-muted-foreground">
                            Enable only when this user requires
                            PostgreSQL replication access.
                        </p>

                    </div>


                    <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">

                        Aiven generates the initial password.
                        Save it securely when the credentials
                        dialog appears.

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