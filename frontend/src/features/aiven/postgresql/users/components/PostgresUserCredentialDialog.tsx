import { useState } from "react";

import {
    KeyRound,
    AlertTriangle,
} from "lucide-react";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

import {
    AppSecretField,
} from "@/components/common/AppSecretField";

import {
    AppKeyValueTable,
} from "@/components/common/AppKeyValueTable";

import type {
    AivenPostgresUserCredential,
} from "../../types/aivenPostgres.types";


interface PostgresUserCredentialDialogProps {

    credential: AivenPostgresUserCredential;

    onClose: () => void;
}


export function PostgresUserCredentialDialog({
    credential,
    onClose,
}: PostgresUserCredentialDialogProps) {

    const [acknowledged, setAcknowledged] =
        useState(false);


    const hasPassword =

        credential.passwordAvailable &&

        Boolean(credential.password);


    function handleClose() {

        if (
            hasPassword &&
            !acknowledged
        ) return;

        onClose();

    }


    return (
        <AppModal
            open
            onClose={handleClose}
            title="PostgreSQL User Credentials"
            description="Save the generated credentials securely."
            icon={<KeyRound className="size-5" />}
            width={580}
            height={520}
            footer={

                <div className="flex justify-end">

                    <Button
                        disabled={
                            hasPassword &&
                            !acknowledged
                        }
                        onClick={handleClose}
                    >
                        Done
                    </Button>

                </div>

            }
        >

            <div className="space-y-5">

                <div className="flex items-start gap-3 rounded-md border border-amber-500/30 bg-amber-500/5 p-4">

                    <AlertTriangle className="size-5 shrink-0 text-amber-600" />

                    <div className="space-y-1">

                        <p className="text-sm font-medium">
                            Save your password
                        </p>

                        <p className="text-xs text-muted-foreground">

                            This application will discard the
                            generated password when this dialog closes.

                        </p>

                    </div>

                </div>


                <AppKeyValueTable
                    items={[

                        {
                            id: "username",
                            label: "Username",
                            value: credential.username,
                            copyValue: credential.username,
                            monospace: true,
                        },

                        {
                            id: "encryption",
                            label: "Password Encryption",
                            value:
                                credential.passwordEncryptionType ??
                                "—",
                        },

                    ]}
                />


                {hasPassword ? (

                    <AppSecretField
                        label="Generated Password"
                        value={credential.password}
                        copyable
                    />

                ) : (

                    <div className="rounded-md border p-3 text-sm text-muted-foreground">

                        The provider did not return a password.
                        Use the password reset operation if required.

                    </div>

                )}


                {hasPassword && (

                    <Label className="flex items-center gap-2">

                        <input
                            type="checkbox"
                            checked={acknowledged}
                            className="size-4 accent-primary"
                            onChange={(event) =>
                                setAcknowledged(
                                    event.target.checked,
                                )
                            }
                        />

                        I have saved the credentials securely.

                    </Label>

                )}

            </div>

        </AppModal>
    );
}