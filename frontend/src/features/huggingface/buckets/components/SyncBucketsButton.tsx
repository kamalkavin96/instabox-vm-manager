import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncHuggingFaceBucketsMutation,
} from "../api/huggingFaceBucketApi";

interface Props {
    accountId: string;
    disabled?: boolean;
}

const SyncBucketsButton = ({
    accountId,
    disabled = false,
}: Props) => {

    const [syncBuckets, { isLoading }] =
        useSyncHuggingFaceBucketsMutation({
            fixedCacheKey: `sync-buckets-${accountId}`,
        });

    const handleSync = async () => {

        try {

            const buckets = await syncBuckets(accountId).unwrap();

            toast.success(
                `Bucket synchronization completed. ${buckets.length} buckets available.`
            );

        } catch {

            toast.error("Failed to synchronize buckets");

        }
    };

    return (
        <Button
            variant="outline"
            onClick={handleSync}
            disabled={disabled || isLoading || !accountId}
        >
            <RefreshCw
                className={`size-4 ${isLoading ? "animate-spin" : ""}`}
            />

            {isLoading ? "Syncing Buckets..." : "Sync Buckets"}
        </Button>
    );
};

export default SyncBucketsButton;