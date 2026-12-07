import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncAllGcpProjectsMutation,
    useSyncGcpAccountProjectsMutation,
    useSyncGcpParentProjectsMutation,
} from "../api/gcpProjectApi";

interface Props {

    accountId?: number;

    parent?: string;

    label?: string;

    className?: string;
}

export default function SyncGcpProjectsButton({

    accountId,

    parent,

    label = "Sync Projects",

    className,

}: Props) {

    const [syncAll, allState] =
        useSyncAllGcpProjectsMutation({
            fixedCacheKey: "gcp-global-project-sync",
        });

    const [syncAccount, accountState] =
        useSyncGcpAccountProjectsMutation();

    const [syncParent, parentState] =
        useSyncGcpParentProjectsMutation();

    const loading =
        allState.isLoading ||
        accountState.isLoading ||
        parentState.isLoading;

    const handleSync = async () => {

        try {

            const result =
                accountId !== undefined

                    ? parent

                        ? await syncParent({
                            accountId,
                            parent,
                        }).unwrap()

                        : await syncAccount(
                            accountId
                        ).unwrap()

                    : await syncAll().unwrap();

            const message =
                `${result.synchronizedProjects} projects synchronized`;

            switch (result.status) {

                case "FAILED":

                    toast.error("Project synchronization failed");
                    break;

                case "PARTIAL_SUCCESS":

                    toast.warning(
                        `${message}. Some accounts failed.`
                    );
                    break;

                case "EMPTY":

                    toast.info("No GCP accounts registered");
                    break;

                default:

                    toast.success(message);
            }

        } catch {

            toast.error(
                "Unable to synchronize GCP projects"
            );
        }
    };

    return (

        <Button
            type="button"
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