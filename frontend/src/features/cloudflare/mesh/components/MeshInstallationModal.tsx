import { useEffect, useState } from "react";

import {

    Copy,

    Eye,

    EyeOff,

    Loader2,

    Terminal,

} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {

    Dialog,

    DialogContent,

    DialogHeader,

    DialogTitle,

    DialogDescription,

} from "@/components/ui/dialog";

import type {

    CloudflareMeshNode,

    MeshTokenResponse,

} from "../types/mesh.types";

interface Props {

    node: CloudflareMeshNode;

    open: boolean;

    onOpenChange: (open: boolean) => void;
}

const API_BASE_URL = (

    import.meta.env.VITE_API_BASE_URL ?? "/api/v1"

).replace(/\/$/, "");

const INSTALL_COMMAND = `curl -fsSL https://pkg.cloudflareclient.com/pubkey.gpg | sudo gpg --yes --dearmor -o /usr/share/keyrings/cloudflare-warp-archive-keyring.gpg

echo "deb [signed-by=/usr/share/keyrings/cloudflare-warp-archive-keyring.gpg] https://pkg.cloudflareclient.com/ $(. /etc/os-release && echo $VERSION_CODENAME) main" | sudo tee /etc/apt/sources.list.d/cloudflare-client.list

sudo apt-get update
sudo apt-get install -y cloudflare-mesh`;

export function MeshInstallationModal({

    node,

    open,

    onOpenChange,

}: Props) {

    const [token, setToken] = useState("");

    const [visible, setVisible] = useState(false);

    const [loading, setLoading] = useState(false);

    const [requestToken, setRequestToken] =
        useState(false);

    useEffect(() => {

        if (!open || !requestToken) return;

        const controller = new AbortController();

        const fetchToken = async () => {

            setLoading(true);

            try {

                const response = await fetch(

                    `${API_BASE_URL}/cloudflare/mesh/account/`
                    + `${encodeURIComponent(node.accountId)}/`
                    + `${encodeURIComponent(node.nodeId)}/token`,

                    {

                        credentials: "include",

                        cache: "no-store",

                        signal: controller.signal,

                    }

                );

                if (!response.ok) {

                    throw new Error(
                        "Unable to retrieve installation token"
                    );
                }

                const data: MeshTokenResponse =
                    await response.json();

                if (!controller.signal.aborted) {

                    setToken(data.token);
                }

            } catch (error) {

                if (!controller.signal.aborted) {

                    toast.error(
                        error instanceof Error
                            ? error.message
                            : "Unable to retrieve token"
                    );

                    setRequestToken(false);
                }

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);
                }
            }
        };

        void fetchToken();

        return () => controller.abort();

    }, [
        open,
        requestToken,
        node.accountId,
        node.nodeId,
    ]);

    const closeModal = (value: boolean) => {

        if (!value) {

            setToken("");

            setVisible(false);

            setRequestToken(false);

            setLoading(false);
        }

        onOpenChange(value);
    };

    const copy = async (value: string) => {

        try {

            await navigator.clipboard.writeText(value);

            toast.success("Copied to clipboard");

        } catch {

            toast.error("Clipboard unavailable");
        }
    };

    const registerCommand =

        `read -rs MESH_NODE_TOKEN\n`
        + `sudo warp-cli --accept-tos connector new "$MESH_NODE_TOKEN"\n`
        + `unset MESH_NODE_TOKEN\n`
        + `sudo warp-cli --accept-tos connect`;

    return (

        <Dialog
            open={open}
            onOpenChange={closeModal}
        >

            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[750px]">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">

                        <Terminal className="size-5" />

                        Install Mesh Node

                    </DialogTitle>

                    <DialogDescription>

                        Connect {node.name} to your private network.

                    </DialogDescription>

                </DialogHeader>

                <div className="space-y-5">

                    <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-sm">

                        Complete the Cloudflare Mesh account setup
                        before registering this node.

                    </div>

                    <section className="space-y-2">

                        <h3 className="font-semibold">

                            Step 1 — Install on Debian / Ubuntu

                        </h3>

                        <pre className="overflow-auto rounded-lg bg-muted p-4 text-xs">

                            {INSTALL_COMMAND}

                        </pre>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copy(INSTALL_COMMAND)}
                        >

                            <Copy className="size-4" />

                            Copy Install Commands

                        </Button>

                    </section>

                    <section className="space-y-2">

                        <h3 className="font-semibold">

                            Step 2 — Retrieve Node Token

                        </h3>

                        {!token ? (

                            <Button
                                variant="outline"
                                disabled={loading}
                                onClick={() => setRequestToken(true)}
                            >

                                {loading && (

                                    <Loader2 className="size-4 animate-spin" />

                                )}

                                Generate / Retrieve Token

                            </Button>

                        ) : (

                            <div className="flex items-center gap-2">

                                <code className="min-w-0 flex-1 break-all rounded-lg border p-3 text-xs">

                                    {visible
                                        ? token
                                        : "••••••••••••••••••••••••"
                                    }

                                </code>

                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setVisible(!visible)}
                                    aria-label="Toggle token visibility"
                                >

                                    {visible ? <EyeOff /> : <Eye />}

                                </Button>

                                <Button
                                    variant="outline"
                                    size="icon"
                                    aria-label="Copy token"
                                    onClick={() => copy(token)}
                                >

                                    <Copy />

                                </Button>

                            </div>

                        )}

                    </section>

                    <section className="space-y-2">

                        <h3 className="font-semibold">

                            Step 3 — Register and Connect

                        </h3>

                        <pre className="overflow-auto rounded-lg bg-muted p-4 text-xs">

                            {registerCommand}

                        </pre>

                        <p className="text-xs text-muted-foreground">

                            Paste the token when the read command waits
                            for input, then press Enter. Do not reuse
                            this token for unrelated VMs.

                        </p>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copy(registerCommand)}
                        >

                            <Copy className="size-4" />

                            Copy Registration Commands

                        </Button>

                    </section>

                    <section className="space-y-2">

                        <h3 className="font-semibold">

                            Step 4 — Verify Connection

                        </h3>

                        <pre className="rounded-lg bg-muted p-4 text-xs">

                            {"warp-cli status"}

                        </pre>

                    </section>

                </div>

            </DialogContent>

        </Dialog>

    );
}