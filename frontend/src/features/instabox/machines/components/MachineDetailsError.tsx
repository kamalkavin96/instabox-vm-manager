import {
    AlertCircle,
    ArrowLeft,
    RefreshCw,
} from "lucide-react";

import { Link } from "react-router-dom";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
    MACHINE_LIST_PATH,
} from "../constants/machine.constants";

interface Props {
    validId: boolean;
    fetching?: boolean;
    onRetry: () => void;
}

export default function MachineDetailsError({
    validId,
    fetching = false,
    onRetry,
}: Readonly<Props>) {

    return (
        <div className="flex h-full min-h-0 flex-col">

            <AppPageHeader

                title="Machine Details"

                className="shrink-0"

                actions={
                    <Button
                        variant="outline"
                        size="sm"
                        asChild
                    >
                        <Link to={MACHINE_LIST_PATH}>
                            <ArrowLeft className="size-4" />
                            Back
                        </Link>
                    </Button>
                }
            />

            <div className="
                flex min-h-48 flex-1 flex-col
                items-center justify-center gap-3
                rounded-md border border-border
                bg-card p-6 text-center
            ">

                <div className="
                    flex size-12 items-center justify-center
                    rounded-lg bg-destructive/10
                ">
                    <AlertCircle className="size-6 text-destructive" />
                </div>

                <h2 className="text-sm font-semibold">
                    {validId
                        ? "Unable to load machine"
                        : "Invalid machine ID"
                    }
                </h2>

                <p className="text-xs text-muted-foreground">
                    {validId
                        ? "Machine not found or backend unavailable."
                        : "The requested machine identifier is invalid."
                    }
                </p>

                {validId && (
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={fetching}
                        onClick={onRetry}
                    >
                        <RefreshCw className={cn(
                            "size-3.5",
                            fetching && "animate-spin"
                        )} />

                        Retry
                    </Button>
                )}

            </div>

        </div>
    );
}