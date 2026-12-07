import { useState } from "react";

import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

import {

    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,

} from "@/components/ui/dialog";

import {

    useUpdateCloudflareDomainMutation,

    useSyncCloudflareDomainMutation,

} from "../api/cloudflareDomainApi";

import type {

    CloudflareDomain,
    DomainWorkflow,

} from "../types/domain.types";

import {
    getErrorMessage,
} from "../utils/domain.utils";

import {
    DomainWorkflowPanel,
} from "./DomainWorkflowPanel";

interface Props {

    domain: CloudflareDomain;

    open: boolean;

    onOpenChange: (open: boolean) => void;
}

export function DomainAutoRenewModal({

    domain,

    open,

    onOpenChange,

}: Props) {

    const [enabled, setEnabled] =
        useState(domain.autoRenew === true);

    const [workflow, setWorkflow] =
        useState<DomainWorkflow | null>(null);

    const [updateDomain, { isLoading }] =
        useUpdateCloudflareDomainMutation();

    const [syncDomain] =
        useSyncCloudflareDomainMutation();

    const params = {

        accountId: domain.accountId,

        domainName: domain.domainName,

    };

    const submit = async () => {

        try {

            const result = await updateDomain({

                ...params,

                autoRenew: enabled,

            }).unwrap();

            setWorkflow(result);

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to confirm update. Check status before retrying."
                )
            );
        }
    };

    const onSucceeded = async () => {

        try {

            await syncDomain(params).unwrap();

            toast.success("Domain settings synchronized");

        } catch {

            toast.warning(
                "Update completed. Please synchronize the domain."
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

                        Automatic Renewal

                    </DialogTitle>

                    <DialogDescription>

                        Manage renewal settings for {domain.domainName}.

                    </DialogDescription>

                </DialogHeader>

                {workflow ? (

                    <DomainWorkflowPanel
                        params={params}
                        operation="update"
                        initialWorkflow={workflow}
                        onSucceeded={onSucceeded}
                    />

                ) : (

                    <>

                        <div className="flex items-center justify-between rounded-lg border p-4">

                            <div>

                                <p className="font-medium">

                                    Auto Renewal

                                </p>

                                <p className="text-xs text-muted-foreground">

                                    Renew automatically before expiration.

                                </p>

                            </div>

                            <Switch
                                checked={enabled}
                                onCheckedChange={setEnabled}
                                disabled={isLoading}
                            />

                        </div>

                        {!enabled && (

                            <p className="text-sm text-amber-600">

                                Disabling auto-renewal may cause
                                the domain to expire unless you
                                renew it manually.

                            </p>

                        )}

                    </>

                )}

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={() => onOpenChange(false)}
                    >

                        {workflow ? "Close" : "Cancel"}

                    </Button>

                    {!workflow && (

                        <Button
                            disabled={
                                isLoading
                                || enabled === domain.autoRenew
                            }
                            onClick={submit}
                        >

                            {isLoading && (

                                <Loader2 className="size-4 animate-spin" />

                            )}

                            Save Changes

                        </Button>

                    )}

                </DialogFooter>

            </DialogContent>

        </Dialog>

    );
}