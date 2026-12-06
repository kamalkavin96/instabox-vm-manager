import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncHuggingFaceSpacesMutation,
} from "../api/huggingFaceSpaceApi";

interface Props {
    accountId: string;
    disabled?: boolean;
}

export default function SyncSpacesButton({
    accountId,
    disabled = false,
}: Props) {

    const [syncSpaces, { isLoading }] =
        useSyncHuggingFaceSpacesMutation({
            fixedCacheKey: `sync-spaces-${accountId}`,
        });

    const handleSync = async () => {
        if (!accountId || isLoading) return;

        try {
            const spaces = await syncSpaces(accountId).unwrap();

            toast.success(
                `Successfully synchronized ${spaces.length} Spaces`
            );

        } catch {
            toast.error("Failed to synchronize Hugging Face Spaces");
        }
    };

    return (
        <Button
            variant="outline"
            disabled={disabled || isLoading || !accountId}
            onClick={handleSync}
        >
            <RefreshCw
                className={`size-4 ${
                    isLoading ? "animate-spin" : ""
                }`}
            />

            {isLoading ? "Syncing Spaces..." : "Sync Spaces"}
        </Button>
    );
}