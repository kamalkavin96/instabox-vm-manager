import { HardDrive, Plus } from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";
import { Button } from "@/components/ui/button";

export default function BucketsPage() {
    return (
        <>
            <AppPageHeader
                title="Storage Buckets"
                subtitle="Manage Hugging Face storage buckets"
                breadcrumb="Hugging Face / Storage Buckets"
                icon={<HardDrive size={22} />}
                actions={
                    <Button disabled>
                        <Plus size={16} />
                        Create Bucket
                    </Button>
                }
            />

            <div className="flex min-h-72 flex-col items-center justify-center rounded-md border border-dashed">

                <HardDrive
                    size={40}
                    className="mb-3 text-muted-foreground"
                />

                <h2 className="font-semibold">
                    No Storage Buckets
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                    Connect the Hugging Face API to manage storage.
                </p>

            </div>
        </>
    );
}