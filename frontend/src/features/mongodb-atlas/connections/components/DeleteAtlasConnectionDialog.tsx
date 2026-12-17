import { useRef, useState } from "react";

import {
    AlertTriangle,
    Loader2,
    Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
    onClose: () => void;
    onConfirm: (connectionId: string) => Promise<void>;
}

function DeleteConnectionContent({
    connection,
    onClose,
    onConfirm,
}: Omit<Props, "connection"> & {
    connection: AtlasConnectionResponse;
}) {

    const [confirmation, setConfirmation] =
        useState("");

    const [isDeleting, setIsDeleting] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const submitting = useRef(false);

    const handleDelete = async () => {

        if (
            confirmation !== "DELETE"
            || submitting.current
        ) {
            return;
        }

        submitting.current = true;
        setIsDeleting(true);
        setError(null);

        try {

            await onConfirm(connection.id);

            onClose();

        } catch {

            setError("Unable to delete connection.");

        } finally {

            submitting.current = false;
            setIsDeleting(false);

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

            <DialogContent>

                <DialogHeader>

                    <DialogTitle className="text-destructive">

                        Delete Database Connection

                    </DialogTitle>

                    <DialogDescription>

                        Remove the saved profile
                        {" "}{connection.connectionName}.

                    </DialogDescription>

                </DialogHeader>

                <Alert variant="destructive">

                    <AlertTriangle className="size-4" />

                    <AlertDescription>

                        The saved connection configuration and
                        encrypted credentials will be permanently
                        removed from Cloud Manager.

                        {" "}The actual MongoDB database and
                        database users will not be deleted.

                    </AlertDescription>

                </Alert>

                {connection.defaultConnection && (

                    <Alert>

                        <AlertDescription>

                            This is the default connection.
                            The backend will promote another saved
                            profile if one remains.

                        </AlertDescription>

                    </Alert>

                )}

                <div className="space-y-2">

                    <Label htmlFor="atlas-delete-confirmation">
                        Type DELETE to confirm
                    </Label>

                    <Input
                        id="atlas-delete-confirmation"
                        value={confirmation}
                        disabled={isDeleting}
                        autoComplete="off"
                        onChange={event =>
                            setConfirmation(event.target.value)
                        }
                    />

                </div>

                {error && (

                    <p role="alert" className="text-sm text-destructive">
                        {error}
                    </p>

                )}

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isDeleting}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="destructive"
                        disabled={
                            isDeleting
                            || confirmation !== "DELETE"
                        }
                        onClick={() => void handleDelete()}
                    >

                        {isDeleting ? (

                            <Loader2 className="mr-2 size-4 animate-spin" />

                        ) : (

                            <Trash2 className="mr-2 size-4" />

                        )}

                        Delete Connection

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}

export default function DeleteAtlasConnectionDialog(
    props: Props,
) {

    if (!props.connection) {
        return null;
    }

    return (
        <DeleteConnectionContent
            key={props.connection.id}
            {...props}
            connection={props.connection}
        />
    );
}
