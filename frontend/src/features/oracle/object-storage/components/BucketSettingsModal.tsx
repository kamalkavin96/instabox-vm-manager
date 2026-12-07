import { useState } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { Checkbox } from "@/components/ui/checkbox";

import {

    Dialog,

    DialogContent,

    DialogHeader,

    DialogTitle,

    DialogDescription,

    DialogFooter,

} from "@/components/ui/dialog";

import {

    useUpdateOracleBucketMutation,

} from "../api/oracleObjectStorageApi";

import type {

    OracleBucket,

    BucketUpdateRequest,

} from "../types/objectStorage.types";

import {

    getErrorMessage,

} from "../../tenancies/utils/tenancy.utils";

export default function BucketSettingsModal({

    bucket,

    onClose,

}: {

    bucket: OracleBucket;

    onClose: () => void;

}) {

    const [versioning, setVersioning] = useState(

        bucket.versioning === "Enabled",

    );

    const [events, setEvents] = useState(

        bucket.objectEventsEnabled ?? false,

    );

    const [confirmed, setConfirmed] = useState(false);

    const [update, { isLoading }] =
        useUpdateOracleBucketMutation();

    async function save() {

        const body: BucketUpdateRequest = {};

        if (versioning !== (bucket.versioning === "Enabled")) {

            body.versioning = versioning

                ? "Enabled"

                : "Suspended";
        }

        if (events !== bucket.objectEventsEnabled) {

            body.objectEventsEnabled = events;
        }

        if (Object.keys(body).length === 0) {

            onClose();

            return;
        }

        try {

            await update({

                id: bucket.id,

                body,

            }).unwrap();

            toast.success("Bucket settings updated");

            onClose();

        } catch (error) {

            toast.error(

                getErrorMessage(error, "Update failed"),

            );
        }
    }

    return (

        <Dialog

            open

            onOpenChange={open => {

                if (!open && !isLoading) onClose();

            }}

        >

            <DialogContent>

                <DialogHeader>

                    <DialogTitle>Bucket Settings</DialogTitle>

                    <DialogDescription>

                        {bucket.bucketName}

                    </DialogDescription>

                </DialogHeader>

                <div className="space-y-5">

                    <label className="flex items-center gap-3">

                        <Checkbox

                            checked={versioning}

                            onCheckedChange={value =>

                                setVersioning(value === true)

                            }

                        />

                        Enable object versioning

                    </label>

                    <label className="flex items-center gap-3">

                        <Checkbox

                            checked={events}

                            onCheckedChange={value =>

                                setEvents(value === true)

                            }

                        />

                        Enable object events

                    </label>

                    <p className="rounded-lg bg-muted p-3 text-sm">

                        Suspending versioning does not delete existing

                        object versions. Retained versions consume storage.

                    </p>

                    <label className="flex items-start gap-3 text-sm">

                        <Checkbox

                            checked={confirmed}

                            onCheckedChange={value =>

                                setConfirmed(value === true)

                            }

                        />

                        Confirm these configuration changes.

                    </label>

                </div>

                <DialogFooter>

                    <Button

                        variant="outline"

                        disabled={isLoading}

                        onClick={onClose}

                    >

                        Cancel

                    </Button>

                    <Button

                        disabled={!confirmed || isLoading}

                        onClick={() => void save()}

                    >

                        Save Settings

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}