import { useState } from "react";

import {
    AlertTriangle,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import {
    useBatchCloudflareDnsRecordsMutation,
} from "../api/cloudflareDnsRecordApi";

import type {
    CloudflareDnsRecord,
} from "../types/dns-record.types";

interface BulkDeleteDnsRecordsModalProps {

    records: CloudflareDnsRecord[];

    open: boolean;

    onOpenChange: (open: boolean) => void;

    onDeleted: (keys: string[]) => void;
}

import {
    getDnsRecordKey,
} from "../utils/dns-record.utils";

function BulkDeleteForm({

    records,

    onOpenChange,

    onDeleted,

}: BulkDeleteDnsRecordsModalProps) {

    const [confirmation, setConfirmation] =
        useState("");

    const [deleting, setDeleting] =
        useState(false);

    const [batchRecords] =
        useBatchCloudflareDnsRecordsMutation();

    const handleDelete = async () => {

        if (
            confirmation !== "DELETE"
            || !records.length
            || deleting
        ) {

            return;
        }

        setDeleting(true);

        const groups = new Map<
            string,
            CloudflareDnsRecord[]
        >();

        for (const record of records) {

            const key =
                `${record.accountId}:${record.zoneId}`;

            const group = groups.get(key) ?? [];

            group.push(record);

            groups.set(key, group);
        }

        const deletedKeys: string[] = [];

        let unconfirmed = 0;

        try {

            for (const group of groups.values()) {

                const first = group[0];

                try {

                    await batchRecords({

                        accountId: first.accountId,

                        zoneId: first.zoneId,

                        body: {

                            deletes: group.map((record) => ({

                                id: record.recordId,

                            })),

                        },

                    }).unwrap();

                    deletedKeys.push(
                        ...group.map(getDnsRecordKey)
                    );

                } catch {

                    unconfirmed += group.length;
                }
            }

            onDeleted(deletedKeys);

            if (unconfirmed > 0) {

                toast.warning(
                    `${deletedKeys.length} deletions confirmed; `
                    + `${unconfirmed} unconfirmed. `
                    + "Synchronize affected zones before retrying."
                );

            } else {

                toast.success(
                    `${deletedKeys.length} DNS records deleted`
                );
            }

            onOpenChange(false);

        } finally {

            setDeleting(false);
        }
    };

    return (

        <div className="space-y-4">

            <div className="max-h-48 space-y-2 overflow-auto rounded-lg border p-3">

                {records.map((record) => (

                    <div
                        key={getDnsRecordKey(record)}
                        className="break-all text-sm"
                    >

                        {record.type} — {record.name}

                    </div>

                ))}

            </div>

            <p className="text-sm text-destructive">

                These records will be permanently deleted from
                Cloudflare. Operations across different zones
                are not atomic.

            </p>

            <Input
                value={confirmation}
                placeholder="Type DELETE to confirm"
                disabled={deleting}
                onChange={(event) =>
                    setConfirmation(event.target.value)
                }
            />

            <DialogFooter>

                <Button
                    variant="outline"
                    disabled={deleting}
                    onClick={() => onOpenChange(false)}
                >

                    Cancel

                </Button>

                <Button
                    variant="destructive"
                    disabled={
                        deleting
                        || confirmation !== "DELETE"
                        || records.length === 0
                    }
                    onClick={handleDelete}
                >

                    {deleting && (

                        <Loader2 className="size-4 animate-spin" />

                    )}

                    Delete {records.length} Records

                </Button>

            </DialogFooter>

        </div>

    );
}

export function BulkDeleteDnsRecordsModal(
    props: BulkDeleteDnsRecordsModalProps
) {

    return (

        <Dialog
            open={props.open}
            onOpenChange={props.onOpenChange}
        >

            <DialogContent>

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">

                        <AlertTriangle className="size-5 text-destructive" />

                        Bulk Delete DNS Records

                    </DialogTitle>

                    <DialogDescription>

                        Delete {props.records.length} selected records.

                    </DialogDescription>

                </DialogHeader>

                {props.open && (

                    <BulkDeleteForm {...props} />

                )}

            </DialogContent>

        </Dialog>

    );
}