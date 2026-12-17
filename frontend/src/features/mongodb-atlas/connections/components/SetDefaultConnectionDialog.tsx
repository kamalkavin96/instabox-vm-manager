import {
    useRef,
    useState,
} from "react";

import {
    Star,
    ArrowRight,
    Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import {
    Alert,
    AlertDescription,
} from "@/components/ui/alert";

import type {
    AtlasConnectionResponse,
} from "../types/atlasConnection.types";

interface Props {
    connection: AtlasConnectionResponse | null;
    currentDefault: AtlasConnectionResponse | null;
    onClose: () => void;
    onConfirm: (connectionId: string) => Promise<void>;
}

function SetDefaultContent({
    connection,
    currentDefault,
    onClose,
    onConfirm,
}: Omit<Props, "connection"> & {
    connection: AtlasConnectionResponse;
}) {

    const submitting = useRef(false);

    const [isSaving, setIsSaving] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const handleConfirm = async () => {

        if (submitting.current) {
            return;
        }

        submitting.current = true;

        setIsSaving(true);
        setError(null);

        try {

            await onConfirm(connection.id);

            onClose();

        } catch {

            setError(
                "Unable to change the default connection. Refresh and try again.",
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

            <DialogContent className="sm:max-w-lg">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">

                        <Star className="size-5 text-amber-500" />

                        Set Default Connection

                    </DialogTitle>

                    <DialogDescription>

                        Change the preferred database connection
                        profile for this cluster.

                    </DialogDescription>

                </DialogHeader>

                <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">

                    <div className="min-w-0 space-y-2 rounded-lg border p-4">

                        <p className="text-xs text-muted-foreground">

                            Current Default

                        </p>

                        <p className="break-words font-medium">

                            {currentDefault?.connectionName || "None"}

                        </p>

                    </div>

                    <ArrowRight className="mx-auto size-5 rotate-90 text-muted-foreground sm:rotate-0" />

                    <div className="min-w-0 space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">

                        <p className="text-xs text-muted-foreground">

                            New Default

                        </p>

                        <p className="break-words font-medium">

                            {connection.connectionName}

                        </p>

                    </div>

                </div>

                <Alert>

                    <AlertDescription>

                        The previous default profile will remain saved.
                        Only the preferred connection selection will change.

                        {" "}This operation does not test the connection
                        or modify MongoDB Atlas.

                    </AlertDescription>

                </Alert>

                {error && (

                    <Alert variant="destructive">

                        <AlertDescription>

                            {error}

                        </AlertDescription>

                    </Alert>

                )}

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isSaving}
                        onClick={onClose}
                    >

                        Cancel

                    </Button>

                    <Button
                        disabled={
                            isSaving
                            || connection.defaultConnection
                        }
                        onClick={() => void handleConfirm()}
                    >

                        {isSaving ? (

                            <Loader2 className="mr-2 size-4 animate-spin" />

                        ) : (

                            <Star className="mr-2 size-4" />

                        )}

                        Set as Default

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}

export default function SetDefaultConnectionDialog(
    props: Props,
) {

    if (!props.connection) {
        return null;
    }

    return (
        <SetDefaultContent
            key={props.connection.id}
            {...props}
            connection={props.connection}
        />
    );
}
