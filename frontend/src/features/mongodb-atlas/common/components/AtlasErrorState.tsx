import {
    AlertCircle,
    RefreshCw,
    Loader2,
} from "lucide-react";

import {
    Button,
} from "@/components/ui/button";

import {
    cn,
} from "@/lib/utils";

import {
    getAtlasErrorMessage,
} from "../utils/atlasError.utils";


interface AtlasErrorStateProps {

    error?: unknown;

    title?: string;

    description?: string;

    onRetry?: () => void;

    isRetrying?: boolean;

    className?: string;

}


export default function AtlasErrorState({

    error,

    title = "Unable to load resources",

    description,

    onRetry,

    isRetrying = false,

    className,

}: AtlasErrorStateProps) {

    const message = description

        ?? getAtlasErrorMessage(

            error,

            "Something went wrong. Please try again.",

        );


    return (

        <div

            role="alert"

            className={cn(

                "flex min-h-64 flex-col items-center justify-center gap-4 rounded-lg border border-destructive/20 bg-destructive/5 p-8 text-center",

                className,

            )}

        >

            <div className="flex size-14 items-center justify-center rounded-full bg-destructive/10">

                <AlertCircle className="size-7 text-destructive" />

            </div>

            <div className="space-y-2">

                <h3 className="font-semibold">

                    {title}

                </h3>

                <p className="max-w-md break-words text-sm text-muted-foreground">

                    {message}

                </p>

            </div>

            {onRetry && (

                <Button

                    type="button"

                    variant="outline"

                    disabled={isRetrying}

                    onClick={onRetry}

                >

                    {isRetrying ? (

                        <Loader2 className="mr-2 size-4 animate-spin" />

                    ) : (

                        <RefreshCw className="mr-2 size-4" />

                    )}

                    {isRetrying ? "Retrying..." : "Try Again"}

                </Button>

            )}

        </div>

    );

}