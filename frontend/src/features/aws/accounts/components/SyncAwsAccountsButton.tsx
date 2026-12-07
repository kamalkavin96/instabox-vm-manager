import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncAwsAccountMutation,
    useSyncAllAwsAccountsMutation,
} from "../api/awsAccountApi";

interface Props {

    accountId?: number;

    label?: string;

    className?: string;

    disabled?: boolean;
}

export default function SyncAwsAccountsButton({

    accountId,

    label,

    className,

    disabled = false,

}: Props) {

    const [syncAccount, accountState] =
        useSyncAwsAccountMutation();

    const [syncAll, globalState] =
        useSyncAllAwsAccountsMutation({
            fixedCacheKey: "aws-global-account-sync",
        });

    const loading =
        accountState.isLoading || globalState.isLoading;

    const handleSync = async () => {

        try {

            if (accountId !== undefined) {

                await syncAccount(accountId).unwrap();

                toast.success("AWS account synchronized");

            } else {

                const result = await syncAll().unwrap();

                if (result.status === "FAILED") {

                    toast.error("AWS synchronization failed");

                } else if (
                    result.status === "PARTIAL_SUCCESS"
                ) {

                    toast.warning(
                        `${result.successfulAccounts} synchronized, ` +
                        `${result.failedAccounts} failed`
                    );

                } else {

                    toast.success(
                        `${result.successfulAccounts} accounts synchronized`
                    );
                }
            }

        } catch {

            toast.error("Unable to synchronize AWS accounts");
        }
    };

    return (

        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || loading}
            onClick={handleSync}
            className={`gap-1.5 ${className ?? ""}`}
        >

            <RefreshCw
                className={`size-3.5 ${
                    loading ? "animate-spin" : ""
                }`}
            />

            {loading
                ? "Syncing..."
                : label ?? (
                    accountId !== undefined
                        ? "Sync"
                        : "Sync All"
                )}

        </Button>
    );
}