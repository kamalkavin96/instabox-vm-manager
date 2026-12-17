import {
    RefreshCw,
    Loader2,
} from "lucide-react";

import {
    Button,
} from "@/components/ui/button";

import {
    cn,
} from "@/lib/utils";


interface AtlasSyncButtonProps {

    onSync: () => void | Promise<void>;

    isSyncing?: boolean;

    disabled?: boolean;

    label?: string;

    loadingLabel?: string;

    iconOnly?: boolean;

    className?: string;

    variant?:
    | "default"
    | "outline"
    | "secondary"
    | "ghost";

}


export default function AtlasSyncButton({

    onSync,

    isSyncing = false,

    disabled = false,

    label = "Sync",

    loadingLabel = "Syncing...",

    iconOnly = false,

    className,

    variant = "outline",

}: AtlasSyncButtonProps) {

    const Icon = isSyncing
        ? Loader2
        : RefreshCw;


    return (

        <Button

            type="button"

            variant={variant}

            size={iconOnly ? "icon" : "default"}

            disabled={disabled || isSyncing}

            aria-label={isSyncing ? loadingLabel : label}

            aria-busy={isSyncing}

            title={isSyncing ? loadingLabel : label}

            className={cn(

                "gap-2",

                iconOnly && "size-8",

                className,

            )}

            onClick={() => void onSync()}

        >

            <Icon

                className={cn(

                    "size-4",

                    isSyncing && "animate-spin",

                )}

            />

            {!iconOnly && (

                isSyncing ? loadingLabel : label

            )}

        </Button>

    );

}