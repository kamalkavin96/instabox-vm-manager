import {
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    KeyRound,
    Loader2,
    AlertTriangle,
    Eye,
    EyeOff,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    resetAivenPostgresUserPassword,
} from "../../services/aivenPostgresCommands";

import {
    useSyncAivenPostgresUsersMutation,
} from "../../services/aivenPostgresApi";

import {
    isValidPostgresPassword,
    isProtectedPostgresUser,
} from "../../utils/aivenPostgres.utils";

import {
    getAivenErrorMessage,
} from "../../../utils/aivenError.utils";

import type {
    AivenPostgresUser,
} from "../../types/aivenPostgres.types";


interface PostgresUserPasswordDialogProps {

    user: AivenPostgresUser;

    credentialId: number;

    onClose: () => void;
}


export function PostgresUserPasswordDialog({
    user,
    credentialId,
    onClose,
}: PostgresUserPasswordDialogProps) {

    const formId = useId();

    const submitting = useRef(false);

    const [password, setPassword] =
        useState("");

    const [repeatPassword, setRepeatPassword] =
        useState("");

    const [confirmation, setConfirmation] =
        useState("");

    const [visible, setVisible] =
        useState(false);

    const [busy, setBusy] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);


    const [syncUsers] =
        useSyncAivenPostgresUsersMutation();


    const valid =

        user.present &&

        !isProtectedPostgresUser(user.username) &&

        isValidPostgresPassword(password) &&

        password.trim().length > 0 &&

        password === repeatPassword &&

        confirmation === user.username;


    function clearPasswords() {

        setPassword("");

        setRepeatPassword("");

        setVisible(false);

    }


    function handleClose() {

        if (submitting.current) return;

        clearPasswords();

        onClose();

    }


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

            await resetAivenPostgresUserPassword({

                credentialId,

                serviceId: user.serviceId,

                username: user.username,

                confirmation,

                request: {

                    new_password: password,

                },

            });


            clearPasswords();


            toast.success(
                "Password reset accepted by Aiven",
            );


            try {

                await syncUsers({

                    credentialId,

                    serviceId: user.serviceId,

                }).unwrap();

            } catch {

                toast.warning(
                    "Password reset succeeded, but synchronization failed.",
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

            setBusy(false);

        }
    }


    return (
        <AppModal
            open
            onClose={handleClose}
            title="Reset PostgreSQL Password"
            description={user.username}
            icon={<KeyRound className="size-5" />}
            busy={busy}
            width={560}
            height={620}
            footer={

                <div className="flex justify-end gap-2">

                    <Button
                        variant="outline"
                        disabled={busy}
                        onClick={handleClose}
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

                        Reset Password

                    </Button>

                </div>

            }
        >

            <form
                id={formId}
                onSubmit={handleSubmit}
                className="space-y-4"
            >

                <div className="flex items-start gap-3 rounded-md border border-amber-500/30 bg-amber-500/5 p-3">

                    <AlertTriangle className="size-5 shrink-0 text-amber-600" />

                    <p className="text-sm">

                        Applications using the old password
                        may lose connectivity. Update their
                        credentials after resetting.

                    </p>

                </div>


                <fieldset
                    disabled={busy}
                    className="space-y-4"
                >

                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-password`}>
                            New Password *
                        </Label>

                        <div className="flex gap-2">

                            <Input
                                id={`${formId}-password`}
                                type={visible ? "text" : "password"}
                                value={password}
                                minLength={8}
                                maxLength={256}
                                autoComplete="new-password"
                                required
                                onChange={(event) =>
                                    setPassword(event.target.value)
                                }
                            />

                            <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                aria-label={
                                    visible
                                        ? "Hide password"
                                        : "Show password"
                                }
                                onClick={() =>
                                    setVisible(!visible)
                                }
                            >

                                {visible
                                    ? <EyeOff className="size-4" />
                                    : <Eye className="size-4" />}

                            </Button>

                        </div>

                        <p className="text-xs text-muted-foreground">
                            Use a strong, unique password of 8–256 characters.
                        </p>

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-repeat`}>
                            Confirm New Password *
                        </Label>

                        <Input
                            id={`${formId}-repeat`}
                            type={visible ? "text" : "password"}
                            value={repeatPassword}
                            maxLength={256}
                            autoComplete="new-password"
                            required
                            onChange={(event) =>
                                setRepeatPassword(event.target.value)
                            }
                        />

                        {repeatPassword &&
                            password !== repeatPassword && (

                                <p className="text-xs text-destructive">
                                    Passwords do not match.
                                </p>

                            )}

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-confirmation`}>
                            Type the username to confirm
                        </Label>

                        <div className="rounded-md border bg-muted p-2 font-mono text-sm">
                            {user.username}
                        </div>

                        <Input
                            id={`${formId}-confirmation`}
                            value={confirmation}
                            autoComplete="off"
                            spellCheck={false}
                            required
                            onChange={(event) =>
                                setConfirmation(event.target.value)
                            }
                        />

                    </div>

                </fieldset>


                {error && (

                    <p
                        role="alert"
                        className="rounded-md border border-destructive/30 p-3 text-sm text-destructive"
                    >
                        {error}
                    </p>

                )}

            </form>

        </AppModal>
    );
}