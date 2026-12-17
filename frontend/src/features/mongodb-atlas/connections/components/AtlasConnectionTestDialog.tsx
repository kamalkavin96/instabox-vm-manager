import {
    useRef,
    useState,
} from "react";

import {
    Activity,
    Loader2,
    RefreshCw,
    ShieldCheck,
    CircleAlert,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import {
    Alert,
    AlertDescription,
} from "@/components/ui/alert";

import AtlasConnectionTestResult
    from "./AtlasConnectionTestResult";

import type {
    AtlasConnectionTestResponse,
} from "../types/atlasConnection.types";

interface Props {
    open: boolean;
    connectionName: string;
    onClose: () => void;
    onTest: () => Promise<AtlasConnectionTestResponse>;
}

function getSafeTestError(error: unknown): string {

    if (
        typeof error === "object"
        && error !== null
        && "status" in error
    ) {

        switch (error.status) {

            case 401:
                return "Authentication to Cloud Manager is required.";

            case 403:
                return "You are not authorized to perform this connection test.";

            case 404:
                return "The saved connection could not be found.";

            case 409:
                return "Another operation is in progress. Refresh and try again.";

            case 429:
                return "Too many requests. Try again later.";

            case 503:
                return "Connection testing is disabled or temporarily unavailable.";

            case "FETCH_ERROR":
                return "Unable to reach the Cloud Manager backend.";

            case "TIMEOUT_ERROR":
                return "The request timed out. Refresh the connection status before retrying.";
        }
    }

    return "Unable to complete the connection test. Check the backend configuration.";
}

function ConnectionTestContent({
    connectionName,
    onClose,
    onTest,
}: Props) {

    const submitting = useRef(false);

    const [isTesting, setIsTesting] =
        useState(false);

    const [result, setResult] =
        useState<AtlasConnectionTestResponse | null>(null);

    const [error, setError] =
        useState<string | null>(null);

    const handleTest = async () => {

        if (submitting.current) {
            return;
        }

        submitting.current = true;

        setIsTesting(true);
        setResult(null);
        setError(null);

        try {

            const response = await onTest();

            // HTTP 200 does not necessarily mean
            // the MongoDB connection test passed.

            setResult(response);

        } catch (error: unknown) {

            setError(getSafeTestError(error));

        } finally {

            submitting.current = false;

            setIsTesting(false);

        }
    };

    return (
        <Dialog
            open
            onOpenChange={open => {

                if (!open && !submitting.current) {
                    onClose();
                }

            }}
        >

            <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-2xl">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">

                        <Activity className="size-5" />

                        Test Database Connection

                    </DialogTitle>

                    <DialogDescription>

                        Connection: {connectionName}

                    </DialogDescription>

                </DialogHeader>

                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-1">

                    {!isTesting && !result && !error && (

                        <Alert>

                            <ShieldCheck className="size-4" />

                            <AlertDescription>

                                The backend will attempt to connect using
                                the saved configuration and execute a
                                database ping.

                                {" "}Saved passwords and connection
                                secrets will not be returned to the browser.

                            </AlertDescription>

                        </Alert>

                    )}

                    {isTesting && (

                        <div
                            className="space-y-4 rounded-xl border p-10 text-center"
                            role="status"
                            aria-live="polite"
                        >

                            <Loader2 className="mx-auto size-12 animate-spin text-primary" />

                            <h3 className="font-semibold">

                                Testing Connection

                            </h3>

                            <p className="text-sm text-muted-foreground">

                                Waiting for the backend connection test
                                to complete.

                            </p>

                            <p className="text-xs text-muted-foreground">

                                This may take several seconds.

                            </p>

                        </div>

                    )}

                    {!isTesting && result && (

                        <AtlasConnectionTestResult
                            result={result}
                        />

                    )}

                    {!isTesting && error && (

                        <Alert variant="destructive">

                            <CircleAlert className="size-4" />

                            <AlertDescription>

                                {error}

                            </AlertDescription>

                        </Alert>

                    )}

                </div>

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isTesting}
                        onClick={onClose}
                    >

                        Close

                    </Button>

                    <Button
                        disabled={isTesting}
                        onClick={() => void handleTest()}
                    >

                        {isTesting ? (

                            <Loader2 className="mr-2 size-4 animate-spin" />

                        ) : result || error ? (

                            <RefreshCw className="mr-2 size-4" />

                        ) : (

                            <Activity className="mr-2 size-4" />

                        )}

                        {isTesting
                            ? "Testing..."
                            : result || error
                                ? "Test Again"
                                : "Start Test"}

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}

export default function AtlasConnectionTestDialog(
    props: Props,
) {

    return props.open
        ? <ConnectionTestContent {...props} />
        : null;
}
