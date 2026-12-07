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
    useDeleteLocalCloudflareDomainMutation,
} from "../api/cloudflareDomainApi";

import type {
    CloudflareDomain,
} from "../types/domain.types";

import {
    getErrorMessage,
} from "../utils/domain.utils";

interface Props {

    domain: CloudflareDomain;

    open: boolean;

    onOpenChange: (open: boolean) => void;

    onDeleted?: () => void;
}

export function DeleteLocalDomainModal({

    domain,

    open,

    onOpenChange,

    onDeleted,

}: Props) {

    const [deleteDomain, { isLoading }] =
        useDeleteLocalCloudflareDomainMutation();

    const submit = async () => {

        try {

            await deleteDomain({

                accountId: domain.accountId,

                domainName: domain.domainName,

            }).unwrap();

            toast.success("Local domain record removed");

            onOpenChange(false);

            onDeleted?.();

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Unable to remove domain")
            );
        }
    };

    return (

        <Dialog
            open={open}
            onOpenChange={value => {

                if (!isLoading) onOpenChange(value);
            }}
        >

            <DialogContent>

                <DialogHeader>

                    <DialogTitle>

                        Remove Local Domain Record

                    </DialogTitle>

                    <DialogDescription>

                        Remove {domain.domainName} from Cloud Manager?

                    </DialogDescription>

                </DialogHeader>

                <div className="rounded-lg border p-4 text-sm">

                    This will not cancel your domain registration,
                    disable renewal, remove DNS records or delete
                    your Cloudflare zone.

                    The domain may reappear after synchronization.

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
                        onClick={submit}
                    >

                        {isLoading ? "Removing..." : "Remove Local Record"}

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>

    );
}