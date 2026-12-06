import { useState } from "react";

import Editor from "@monaco-editor/react";

import {
    Code2,
    Download,
    RefreshCw,
    Rocket,
    Loader2,
    AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
    useGetCloudflareWorkerSourceQuery,
    useGetCloudflareWorkerSettingsQuery,
    useUploadCloudflareWorkerSourceMutation,
} from "../api/cloudflareWorkerApi";

import type {
    WorkerIdentifier,
} from "../types/worker.types";

import {
    DEFAULT_WORKER_SOURCE,
    todayUtc,
    parseTags,
    isMultipartSource,
    getErrorMessage,
} from "../utils/worker.utils";

interface WorkerSourceEditorProps extends WorkerIdentifier {
    workerName: string;
    darkMode?: boolean;
    hasDeployment?: boolean;
}

export function WorkerSourceEditor({
    accountId,
    workerId,
    workerName,
    darkMode = false,
    hasDeployment = true,
}: WorkerSourceEditorProps) {

    const args = { accountId, workerId };

    const source = useGetCloudflareWorkerSourceQuery(args);

    const settings = useGetCloudflareWorkerSettingsQuery(args);

    const [uploadSource, { isLoading: deploying }] =
        useUploadCloudflareWorkerSourceMutation();

    const [draft, setDraft] = useState<string | null>(null);

    const [dateOverride, setDateOverride] =
        useState<string | null>(null);

    const [flagsOverride, setFlagsOverride] =
        useState<string | null>(null);

    const [confirmOpen, setConfirmOpen] = useState(false);

    const [newSource, setNewSource] = useState(false);

    const multipart = isMultipartSource(
        source.data?.contentType ?? ""
    );

    const supportedSource = Boolean(
        source.data &&
        !multipart &&
        /javascript|ecmascript|text\/plain/i.test(
            source.data.contentType
        )
    );

    const originalSource = supportedSource
        ? source.data?.sourceCode ?? ""
        : "";

    const code = draft ?? originalSource;

    const compatibilityDate =
        dateOverride ??
        (
            typeof settings.data?.compatibility_date === "string"
                ? settings.data.compatibility_date
                : todayUtc()
        );

    const existingFlags = Array.isArray(
        settings.data?.compatibility_flags
    )
        ? settings.data.compatibility_flags
            .filter((value): value is string =>
                typeof value === "string"
            )
            .join(", ")
        : "";

    const compatibilityFlags =
        flagsOverride ?? existingFlags;

    const editable = supportedSource || newSource;

    const dirty =
        draft !== null ||
        dateOverride !== null ||
        flagsOverride !== null;

    const handleDeploy = async () => {

        if (!editable || !code.trim()) return;

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(compatibilityDate) ||
            compatibilityDate > todayUtc()
        ) {
            toast.error("Select a valid compatibility date");
            return;
        }

        try {
            await uploadSource({
                ...args,

                body: {
                    sourceCode: code,
                    compatibilityDate,
                    compatibilityFlags:
                        parseTags(compatibilityFlags),
                },
            }).unwrap();

            setDraft(null);
            setDateOverride(null);
            setFlagsOverride(null);
            setNewSource(false);
            setConfirmOpen(false);

            toast.success("Worker source uploaded");

        } catch (error) {
            toast.error(
                getErrorMessage(error, "Source upload failed")
            );
        }
    };

    const handleDownload = () => {

        if (!source.data) return;

        const blob = new Blob(
            [source.data.sourceCode],
            {
                type: source.data.contentType,
            }
        );

        const url = URL.createObjectURL(blob);

        const anchor = document.createElement("a");

        anchor.href = url;

        anchor.download = multipart
            ? `${workerName}.multipart.txt`
            : `${workerName}.js`;

        anchor.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const handleRefresh = async () => {

        if (
            dirty &&
            !window.confirm("Discard unsaved source changes?")
        ) {
            return;
        }

        setDraft(null);
        setDateOverride(null);
        setFlagsOverride(null);
        setNewSource(false);

        await Promise.all([
            source.refetch(),
            settings.refetch(),
        ]);
    };

    return (
        <>
            <Card>

                <CardHeader>

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <CardTitle className="flex items-center gap-2">
                            <Code2 className="size-5" />
                            Source Code
                        </CardTitle>

                        <div className="flex flex-wrap gap-2">

                            <Button
                                variant="outline"
                                size="sm"
                                disabled={source.isFetching || deploying}
                                onClick={handleRefresh}
                            >
                                <RefreshCw className="size-4" />
                                Reload
                            </Button>

                            <Button
                                variant="outline"
                                size="sm"
                                disabled={!source.data}
                                onClick={handleDownload}
                            >
                                <Download className="size-4" />
                                Download
                            </Button>

                            <Button
                                size="sm"
                                disabled={
                                    !editable ||
                                    !dirty ||
                                    !code.trim() ||
                                    deploying ||
                                    settings.isFetching ||
                                    (settings.isError && !newSource)
                                }
                                onClick={() => setConfirmOpen(true)}
                            >
                                <Rocket className="size-4" />
                                Deploy
                            </Button>

                        </div>

                    </div>

                </CardHeader>

                <CardContent className="space-y-4">

                    {source.isLoading ? (

                        <Skeleton className="h-[500px] w-full" />

                    ) : multipart ? (

                        <div className="rounded-lg border border-amber-500/30
                                        bg-amber-500/5 p-4">

                            <div className="flex items-center gap-2 font-medium">
                                <AlertTriangle className="size-5 text-amber-500" />
                                Multipart Worker Source
                            </div>

                            <p className="mt-2 text-sm text-muted-foreground">
                                This Worker contains a multipart source
                                response. The current backend supports
                                single-module uploads only.
                                Download the source for inspection.
                            </p>

                        </div>

                    ) : !editable ? (

                        <div className="rounded-lg border p-5">

                            <p className="text-sm text-muted-foreground">
                                Existing JavaScript source is unavailable
                                or its content type is unsupported.
                            </p>

                            {!hasDeployment && source.isError && (
                                <Button
                                    className="mt-3"
                                    variant="outline"
                                    onClick={() => {
                                        setNewSource(true);
                                        setDraft(DEFAULT_WORKER_SOURCE);
                                    }}
                                >
                                    Initialize JavaScript
                                </Button>
                            )}

                        </div>

                    ) : (

                        <>
                            <div className="grid gap-4 md:grid-cols-2">

                                <div className="space-y-2">

                                    <Label>Compatibility Date</Label>

                                    <Input
                                        type="date"
                                        max={todayUtc()}
                                        value={compatibilityDate}
                                        disabled={deploying}
                                        onChange={(event) =>
                                            setDateOverride(event.target.value)
                                        }
                                    />

                                </div>

                                <div className="space-y-2">

                                    <Label>Compatibility Flags</Label>

                                    <Input
                                        value={compatibilityFlags}
                                        placeholder="nodejs_compat"
                                        disabled={deploying}
                                        onChange={(event) =>
                                            setFlagsOverride(event.target.value)
                                        }
                                    />

                                </div>

                            </div>

                            <div className="overflow-hidden rounded-lg border">

                                <div className="flex items-center justify-between
                                                border-b bg-muted/40 px-4 py-2">

                                    <span className="font-mono text-xs">
                                        worker.js
                                    </span>

                                    <span className="text-xs text-muted-foreground">
                                        {dirty ? "Unsaved changes" : "Saved"}
                                    </span>

                                </div>

                                <Editor
                                    height="520px"
                                    language="javascript"
                                    theme={darkMode ? "vs-dark" : "light"}
                                    value={code}
                                    onChange={(value) =>
                                        setDraft(value ?? "")
                                    }
                                    options={{
                                        automaticLayout: true,
                                        fontSize: 13,
                                        tabSize: 4,
                                        minimap: {
                                            enabled: true,
                                        },
                                        wordWrap: "on",
                                        scrollBeyondLastLine: false,
                                        readOnly: deploying,
                                        formatOnPaste: true,
                                        formatOnType: true,
                                    }}
                                />

                            </div>

                        </>

                    )}

                </CardContent>

            </Card>

            <AlertDialog
                open={confirmOpen}
                onOpenChange={(open) => {
                    if (!deploying) setConfirmOpen(open);
                }}
            >
                <AlertDialogContent>

                    <AlertDialogHeader>

                        <AlertDialogTitle>
                            Deploy Worker Source
                        </AlertDialogTitle>

                        <AlertDialogDescription>
                            Upload the current JavaScript source to
                            Cloudflare. This may replace the running
                            Worker and affect its bindings.
                        </AlertDialogDescription>

                    </AlertDialogHeader>

                    <AlertDialogFooter>

                        <Button
                            variant="outline"
                            disabled={deploying}
                            onClick={() => setConfirmOpen(false)}
                        >
                            Cancel
                        </Button>

                        <Button
                            disabled={deploying}
                            onClick={handleDeploy}
                        >
                            {deploying
                                ? <Loader2 className="size-4 animate-spin" />
                                : <Rocket className="size-4" />
                            }

                            Deploy Source
                        </Button>

                    </AlertDialogFooter>

                </AlertDialogContent>
            </AlertDialog>

        </>
    );
}