import { useRef, useState } from "react";

import { Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import AtlasConnectionForm from "./AtlasConnectionForm";

import {
    useAtlasConnectionForm,
} from "../hooks/useAtlasConnectionForm";

import {
    buildUpdateConnectionRequest,
    isSupportedAuthType,
} from "../utils/atlasConnectionValidation.utils";

import type {
    AtlasConnectionResponse,
    AtlasConnectionUpdateRequest,
} from "../types/atlasConnection.types";

interface Props {
    connection: AtlasConnectionResponse | null;
    hasDiscoveredSrv: boolean;
    onClose: () => void;
    onSubmit: (
        connectionId: string,
        request: AtlasConnectionUpdateRequest,
    ) => Promise<void>;
}

function EditConnectionContent({
    connection,
    hasDiscoveredSrv,
    onClose,
    onSubmit,
}: Omit<Props, "connection"> & {
    connection: AtlasConnectionResponse;
}) {

    const form = useAtlasConnectionForm(
        connection,
        hasDiscoveredSrv,
    );

    const submitting = useRef(false);

    const [isSaving, setIsSaving] = useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const supported = isSupportedAuthType(
        connection.authType,
    );

    const submit = async () => {

        if (
            !supported
            || submitting.current
            || !form.validate()
        ) {
            return;
        }

        submitting.current = true;
        setIsSaving(true);
        setError(null);

        try {

            await onSubmit(
                connection.id,
                buildUpdateConnectionRequest(
                    form.values,
                    connection,
                ),
            );

            form.clearSecrets();
            onClose();

        } catch {

            form.clearSecrets();

            setError(
                "Unable to update connection. Check the settings and re-enter required credentials.",
            );

        } finally {

            submitting.current = false;
            setIsSaving(false);

        }
    };

    return (
        <Dialog
            open
            onOpenChange={open => {

                if (!open && !submitting.current) {
                    onClose();
                }

            }}
        >

            <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-2xl">

                <DialogHeader>

                    <DialogTitle>
                        Edit Database Connection
                    </DialogTitle>

                    <DialogDescription>

                        Update {connection.connectionName}.
                        Saved secrets are never retrieved.

                    </DialogDescription>

                </DialogHeader>

                <form
                    className="flex min-h-0 flex-1 flex-col gap-4"
                    onSubmit={event => {

                        event.preventDefault();
                        void submit();

                    }}
                >

                    <div className="min-h-0 flex-1 overflow-y-auto px-1">

                        {!supported ? (

                            <p className="text-sm text-destructive">

                                This profile uses an authentication
                                method not supported by the current editor.

                            </p>

                        ) : (

                            <AtlasConnectionForm
                                form={form}
                                existing={connection}
                                disabled={isSaving}
                                hasDiscoveredSrv={hasDiscoveredSrv}
                            />

                        )}

                        {error && (

                            <p role="alert" className="mt-3 text-sm text-destructive">
                                {error}
                            </p>

                        )}

                    </div>

                    <DialogFooter>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={isSaving}
                            onClick={onClose}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={isSaving || !supported}
                        >

                            {isSaving ? (

                                <Loader2 className="mr-2 size-4 animate-spin" />

                            ) : (

                                <Save className="mr-2 size-4" />

                            )}

                            Save Changes

                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>

        </Dialog>
    );
}

export default function EditAtlasConnectionDialog(
    props: Props,
) {

    if (!props.connection) {
        return null;
    }

    return (
        <EditConnectionContent
            key={props.connection.id}
            {...props}
            connection={props.connection}
        />
    );
}
