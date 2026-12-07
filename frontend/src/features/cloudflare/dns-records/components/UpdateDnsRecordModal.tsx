import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";

import { DnsRecordForm } from "./DnsRecordForm";

import {
    useUpdateCloudflareDnsRecordMutation,
} from "../api/cloudflareDnsRecordApi";

import {
    getErrorMessage,
} from "../utils/dns-record.utils";

import {
    DNS_RECORD_TYPES,
    type DnsRecordRequest,
    type CloudflareDnsRecord,
} from "../types/dns-record.types";

interface UpdateDnsRecordModalProps {

    record: CloudflareDnsRecord;

    zoneName: string;

    open: boolean;

    onOpenChange: (open: boolean) => void;
}

export function UpdateDnsRecordModal({

    record,

    zoneName,

    open,

    onOpenChange,

}: UpdateDnsRecordModalProps) {

    const [
        updateRecord,
        { isLoading },
    ] = useUpdateCloudflareDnsRecordMutation();

    const supported = DNS_RECORD_TYPES.some(
        (type) => type === record.type
    );

    const handleUpdate = async (
        body: DnsRecordRequest
    ) => {

        if (!window.confirm(
            `Update DNS record ${record.name}? `
            + "This may affect existing services."
        )) {

            return;
        }

        try {

            await updateRecord({

                accountId: record.accountId,

                zoneId: record.zoneId,

                recordId: record.recordId,

                body,

            }).unwrap();

            toast.success("DNS record updated successfully");

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to update DNS record"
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

            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">

                <DialogHeader>

                    <DialogTitle>

                        Update DNS Record

                    </DialogTitle>

                    <DialogDescription>

                        Edit {record.type} record for {record.name}.

                    </DialogDescription>

                </DialogHeader>

                {!supported ? (

                    <p className="text-sm text-muted-foreground">

                        This record type is not supported by the
                        current dynamic editor.

                    </p>

                ) : open && (

                    <DnsRecordForm
                        key={record.recordId}
                        zoneName={zoneName}
                        record={record}
                        loading={isLoading}
                        onSubmit={handleUpdate}
                        onCancel={() => onOpenChange(false)}
                    />

                )}

            </DialogContent>

        </Dialog>

    );
}