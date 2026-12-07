import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncAllTailscaleDevicesMutation,
    useSyncTailscaleAccountDevicesMutation,
} from "../api/tailscaleDeviceApi";

interface Props {
    accountId?: number;
    label?: string;
    className?: string;
}

export default function SyncTailscaleDevicesButton({
    accountId,
    label,
    className,
}: Props) {

    const [syncAll, globalState] =
        useSyncAllTailscaleDevicesMutation({
            fixedCacheKey: "tailscale-global-device-sync",
        });

    const [syncAccount, accountState] =
        useSyncTailscaleAccountDevicesMutation();

    const loading =
        globalState.isLoading ||
        accountState.isLoading;

    const handleSync = async () => {

        try {

            if (accountId !== undefined) {

                const count =
                    await syncAccount(accountId).unwrap();

                toast.success(`${count} devices synchronized`);

                return;
            }

            const result = await syncAll().unwrap();

            switch (result.status) {

                case "SUCCESS":

                    toast.success(
                        `${result.synchronizedDevices} devices synchronized`
                    );
                    break;

                case "PARTIAL_SUCCESS":

                    toast.warning(
                        `${result.synchronizedDevices} devices synchronized, ` +
                        `${result.failedAccounts} accounts failed`
                    );
                    break;

                case "EMPTY":

                    toast.info("No Tailscale accounts registered");
                    break;

                case "FAILED":

                    toast.error("Device synchronization failed");
                    break;
            }

        } catch {

            toast.error("Unable to synchronize devices");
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
                    : "Sync Devices"
            )}
        </Button>
    );
}