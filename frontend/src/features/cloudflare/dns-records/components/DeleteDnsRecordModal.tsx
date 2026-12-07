import {
    AlertTriangle,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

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
    useDeleteCloudflareDnsRecordMutation,
} from "../api/cloudflareDnsRecordApi";

import {
    getErrorMessage,
    getDnsRecordContent,
} from "../utils/dns-record.utils";

import type {
    CloudflareDnsRecord,
} from "../types/dns-record.types";

interface DeleteDnsRecordModalProps {

    record: CloudflareDnsRecord;

    open: boolean;

    onOpenChange: (open: boolean) => void;
}

export function DeleteDnsRecordModal({

    record,

    open,

    onOpenChange,

}: DeleteDnsRecordModalProps) {

    const [
        deleteRecord,
        { isLoading },
    ] = useDeleteCloudflareDnsRecordMutation();

    const handleDelete = async () => {

        try {

            await deleteRecord({

                accountId: record.accountId,

                zoneId: record.zoneId,

                recordId: record.recordId,

            }).unwrap();

            toast.success("DNS record deleted");

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to delete DNS record"
                )
            );
        }
    };

    return (

        <Dialog
            open={open}
            onOpenChange={(value) => {

                if (!isLoading) onOpenChange(value);

            }}
        >

            <DialogContent>

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">

                        <AlertTriangle className="size-5 text-destructive" />

                        Delete DNS Record

                    </DialogTitle>

                    <DialogDescription>

                        This permanently deletes the record from Cloudflare.

                    </DialogDescription>

                </DialogHeader>

                <div className="space-y-2 rounded-lg border border-red-500/20 bg-red-500/5 p-4">

                    <p className="font-medium">

                        {record.type} — {record.name}

                    </p>

                    <p className="break-all font-mono text-sm">

                        {getDnsRecordContent(record)}

                    </p>

                    <p className="text-xs text-destructive">

                        Deleting this record may interrupt websites,
                        email delivery or other connected services.

                    </p>

                </div>

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={() => onOpenChange(false)}
                    >

                        Cancel

                    </Button>

                    <Button
                        variant="destructive"
                        disabled={isLoading}
                        onClick={handleDelete}
                    >

                        {isLoading && (

                            <Loader2 className="size-4 animate-spin" />

                        )}

                        Delete Record

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>

    );
}