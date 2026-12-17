import { useRef, useState } from "react";

import { Loader2, Plus } from "lucide-react";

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
    buildCreateConnectionRequest,
} from "../utils/atlasConnectionValidation.utils";

import type {
    AtlasConnectionCreateRequest,
} from "../types/atlasConnection.types";

interface Props {
    open: boolean;
    hasDiscoveredSrv: boolean;
    onOpenChange: (open: boolean) => void;
    onSubmit: (
        request: AtlasConnectionCreateRequest
    ) => Promise<void>;
}

function AddConnectionContent({
    hasDiscoveredSrv,
    onOpenChange,
    onSubmit,
}: Props) {

    const form = useAtlasConnectionForm(
        undefined,
        hasDiscoveredSrv,
    );

    const submitting = useRef(false);

    const [isSaving, setIsSaving] = useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const submit = async () => {

        if (submitting.current || !form.validate()) {
            return;
        }

        submitting.current = true;
        setIsSaving(true);
        setError(null);

        try {

            await onSubmit(
                buildCreateConnectionRequest(form.values),
            );

            form.clearSecrets();
            onOpenChange(false);

        } catch {

            form.clearSecrets();

            setError(
                "Unable to save connection. Check the configuration and re-enter credentials.",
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

                if (!submitting.current) {
                    onOpenChange(open);
                }

            }}
        >

            <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-2xl">

                <DialogHeader>

                    <DialogTitle>
                        Add Database Connection
                    </DialogTitle>

                    <DialogDescription>
                        Save a new connection profile for this cluster.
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

                        <AtlasConnectionForm
                            form={form}
                            disabled={isSaving}
                            hasDiscoveredSrv={hasDiscoveredSrv}
                        />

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
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={isSaving}
                        >

                            {isSaving ? (

                                <Loader2 className="mr-2 size-4 animate-spin" />

                            ) : (

                                <Plus className="mr-2 size-4" />

                            )}

                            Save Connection

                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>

        </Dialog>
    );
}

export default function AddAtlasConnectionDialog(
    props: Props,
) {

    return props.open
        ? <AddConnectionContent {...props} />
        : null;
}
