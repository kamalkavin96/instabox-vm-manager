import {
    ArrowLeft,
    RefreshCw,
    CircleAlert,
    Server,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";

import AppPageHeader from "@/components/common/AppPageHeader";

import { AIVEN_PATHS } from "../../constants/aiven.paths";

import {
    getServiceErrorMessage,
} from "../utils/service.utils";


interface ServiceDetailsErrorProps {

    validId: boolean;

    fetching?: boolean;

    error?: unknown;

    onRetry: () => void;
}


export default function ServiceDetailsError({

    validId,

    fetching = false,

    error,

    onRetry,

}: ServiceDetailsErrorProps) {

    const navigate = useNavigate();


    const title = !validId
        ? "Invalid service details"
        : error
            ? "Unable to load service"
            : "Service not found";


    const description = !validId
        ? "Project ID and service name are required."
        : error
            ? getServiceErrorMessage(error)
            : "The requested service could not be found.";


    return (
        <div className="
            flex h-full min-h-0 min-w-0
            flex-col overflow-hidden
        ">

            <div className="shrink-0">

                <AppPageHeader
                    title="Service Details"
                    breadcrumb="Aiven / Services / Details"
                    icon={<Server className="size-5" />}
                />

            </div>


            <div className="
                flex min-h-0 flex-1
                items-center justify-center
                overflow-y-auto p-4
            ">

                <div className="
                    flex w-full max-w-md flex-col
                    items-center gap-3 rounded-lg
                    border bg-card p-6 text-center
                ">

                    <div className="
                        flex size-11 items-center
                        justify-center rounded-lg
                        border bg-muted/40
                    ">

                        <CircleAlert className="
                            size-5 text-muted-foreground
                        " />

                    </div>


                    <div className="space-y-1">

                        <h2 className="text-sm font-semibold">
                            {title}
                        </h2>

                        <p className="text-xs text-muted-foreground">
                            {description}
                        </p>

                    </div>


                    <div className="mt-1 flex items-center gap-2">

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                                navigate(AIVEN_PATHS.SERVICES)
                            }
                        >
                            <ArrowLeft className="size-3.5" />

                            Back to Services
                        </Button>


                        {validId && (

                            <Button
                                variant="outline"
                                size="sm"
                                disabled={fetching}
                                onClick={onRetry}
                            >
                                <RefreshCw className={`
                                    size-3.5
                                    ${fetching ? "animate-spin" : ""}
                                `} />

                                Retry
                            </Button>

                        )}

                    </div>

                </div>

            </div>

        </div>
    );
}