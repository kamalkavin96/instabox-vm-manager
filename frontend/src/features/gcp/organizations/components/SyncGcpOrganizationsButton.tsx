import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncAllGcpOrganizationsMutation,
    useSyncGcpAccountOrganizationsMutation,
} from "../api/gcpOrganizationApi";

interface Props {
    accountId?: number;
    label?: string;
    className?: string;
}

export default function SyncGcpOrganizationsButton({
    accountId,
    label = "Sync Organizations",
    className,
}: Props) {

    const [syncAll, globalState] =
        useSyncAllGcpOrganizationsMutation({
            fixedCacheKey: "gcp-global-organization-sync",
        });

    const [syncAccount, accountState] =
        useSyncGcpAccountOrganizationsMutation();

    const loading =
        globalState.isLoading || accountState.isLoading;

    const handleSync = async () => {

        try {

            if (accountId !== undefined) {

                const result = await syncAccount(accountId).unwrap();

                toast.success(
                    `${result.synchronizedOrganizations} organizations synchronized`
                );

                return;
            }

            const result = await syncAll().unwrap();

            switch (result.status) {

                case "SUCCESS":
                    toast.success(
                        `${result.synchronizedOrganizations} organizations synchronized`
                    );
                    break;

                case "PARTIAL_SUCCESS":
                    toast.warning(
                        `${result.failedAccounts} accounts failed to synchronize`
                    );
                    break;

                case "EMPTY":
                    toast.info("No GCP accounts registered");
                    break;

                default:
                    toast.error("Synchronization failed");
            }

        } catch {

            toast.error("Unable to synchronize organizations");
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
                className={`mr-2 size-4 ${
                    loading ? "animate-spin" : ""
                }`}
            />
            {loading ? "Synchronizing..." : label}
        </Button>
    );
}