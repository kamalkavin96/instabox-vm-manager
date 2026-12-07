import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncAllTailscaleAuthKeysMutation,
    useSyncTailscaleAccountAuthKeysMutation,
} from "../api/tailscaleAuthKeyApi";

interface Props {
    accountId?: number;
    label?: string;
    className?: string;
}

export default function SyncAuthKeysButton({
    accountId,
    label,
    className,
}: Props) {

    const [syncAll, globalState] =
        useSyncAllTailscaleAuthKeysMutation({
            fixedCacheKey: "tailscale-global-auth-key-sync",
        });

    const [syncAccount, accountState] =
        useSyncTailscaleAccountAuthKeysMutation();

    const loading =
        globalState.isLoading ||
        accountState.isLoading;

    const handleSync = async () => {

        try {

            if (accountId !== undefined) {

                const count =
                    await syncAccount(accountId).unwrap();

                toast.success(`${count} auth keys synchronized`);

                return;
            }

            const result = await syncAll().unwrap();

            switch (result.status) {

                case "SUCCESS":

                    toast.success(
                        `${result.synchronizedKeys} auth keys synchronized`
                    );

                    break;

                case "PARTIAL_SUCCESS":

                    toast.warning(
                        `${result.synchronizedKeys} keys synchronized, ` +
                        `${result.failedAccounts} accounts failed`
                    );

                    break;

                case "EMPTY":

                    toast.info("No Tailscale accounts registered");

                    break;

                case "FAILED":

                    toast.error("Auth key synchronization failed");

                    break;
            }

        } catch {

            toast.error("Unable to synchronize auth keys");
        }
    };

    return (
        <Button
            variant="outline"
            className={className}
            disabled={loading}
            onClick={handleSync}
        >
            <RefreshCw
                className={`size-4 ${loading ? "animate-spin" : ""}`}
            />

            {label ?? (
                accountId === undefined
                    ? "Sync All"
                    : "Sync Keys"
            )}
        </Button>
    );
}