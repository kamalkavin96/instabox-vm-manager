import { Cloud, Plus } from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";
import { Button } from "@/components/ui/button";

export default function WorkersPage() {
    return (
        <>
            <AppPageHeader
                title="Workers"
                subtitle="Manage Cloudflare Workers and deployments"
                breadcrumb="Cloudflare / Workers"
                icon={<Cloud size={22} />}
                actions={
                    <Button disabled>
                        <Plus size={16} />
                        Create Worker
                    </Button>
                }
            />

            <div className="flex min-h-72 flex-col items-center justify-center rounded-md border border-dashed">

                <Cloud
                    size={40}
                    className="mb-3 text-muted-foreground"
                />

                <h2 className="font-semibold">
                    No Workers
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                    Connect the Cloudflare API to manage workers.
                </p>

            </div>
        </>
    );
}