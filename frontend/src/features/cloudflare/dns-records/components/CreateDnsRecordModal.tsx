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
    useCreateCloudflareDnsRecordMutation,
} from "../api/cloudflareDnsRecordApi";

import {
    getErrorMessage,
} from "../utils/dns-record.utils";

import type {
    DnsZoneIdentifier,
    DnsRecordRequest,
} from "../types/dns-record.types";

interface CreateDnsRecordModalProps
    extends DnsZoneIdentifier {

    zoneName: string;

    open: boolean;

    onOpenChange: (open: boolean) => void;
}

export function CreateDnsRecordModal({

    accountId,

    zoneId,

    zoneName,

    open,

    onOpenChange,

}: CreateDnsRecordModalProps) {

    const [
        createRecord,
        { isLoading },
    ] = useCreateCloudflareDnsRecordMutation();

    const handleCreate = async (
        body: DnsRecordRequest
    ) => {

        try {

            await createRecord({

                accountId,

                zoneId,

                body,

            }).unwrap();

            toast.success("DNS record created successfully");

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to create DNS record"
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

                        Add DNS Record

                    </DialogTitle>

                    <DialogDescription>

                        Create a DNS record for {zoneName}.

                    </DialogDescription>

                </DialogHeader>

                {open && (

                    <DnsRecordForm
                        key={`${accountId}:${zoneId}`}
                        zoneName={zoneName}
                        loading={isLoading}
                        onSubmit={handleCreate}
                        onCancel={() => onOpenChange(false)}
                    />

                )}

            </DialogContent>

        </Dialog>

    );
}