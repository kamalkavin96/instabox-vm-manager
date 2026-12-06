import { useEffect, useRef, useState } from "react";

import {
    Terminal,
    Container,
    KeyRound,
    Eye,
    EyeOff,
    Copy,
    Loader2,
    ShieldAlert,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";

import type {
    TunnelIdentifier,
    TunnelTokenResponse,
} from "../types/tunnel.types";

import {
    copyToClipboard,
    copySecret,
    getDockerCommand,
    getDockerCompose,
} from "../utils/tunnel.utils";

type TokenType = "installation" | "management";

const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL ?? "/api/v1"
).replace(/\/$/, "");

interface CommandBlockProps {
    command: string;
}

function CommandBlock({
    command,
}: CommandBlockProps) {

    return (
        <div className="relative rounded-lg border bg-muted/40">

            <Button
                variant="ghost"
                size="icon"
                className="absolute right-2 top-2"
                aria-label="Copy command"
                onClick={() =>
                    copyToClipboard(command, "Command")
                }
            >

                <Copy className="size-4" />

            </Button>

            <pre className="overflow-auto p-4 pr-12 text-xs leading-relaxed">

                {command}

            </pre>

        </div>
    );
}

export function TunnelInstallationPanel({
    accountId,
    tunnelId,
}: TunnelIdentifier) {

    const [token, setToken] =
        useState<string | null>(null);

    const [tokenType, setTokenType] =
        useState<TokenType | null>(null);

    const [visible, setVisible] =
        useState(false);

    const [loading, setLoading] =
        useState<TokenType | null>(null);

    const requestRef =
        useRef<AbortController | null>(null);

    const clearToken = () => {

        setToken(null);
        setTokenType(null);
        setVisible(false);
    };

    useEffect(() => {

        setToken(null);
        setTokenType(null);
        setVisible(false);
        setLoading(null);

        return () => {
            requestRef.current?.abort();
        };

    }, [accountId, tunnelId]);

    // Clear the token after 60 seconds.

    useEffect(() => {

        if (!token) {
            return;
        }

        const timeout = window.setTimeout(() => {

            setToken(null);
            setTokenType(null);
            setVisible(false);

        }, 60_000);

        return () => window.clearTimeout(timeout);

    }, [token]);

    const retrieveToken = async (
        type: TokenType
    ) => {

        requestRef.current?.abort();

        const controller = new AbortController();

        requestRef.current = controller;

        clearToken();

        setLoading(type);

        const basePath =
            `${API_BASE_URL}/cloudflare/tunnels/account/`
            + `${encodeURIComponent(accountId)}/`
            + encodeURIComponent(tunnelId);

        try {

            const response = await fetch(

                type === "installation"
                    ? `${basePath}/token`
                    : `${basePath}/management`,

                {
                    method: type === "installation"
                        ? "GET"
                        : "POST",

                    credentials: "include",

                    headers: {
                        Accept: "application/json",
                    },

                    cache: "no-store",

                    signal: controller.signal,
                }
            );

            if (!response.ok) {

                throw new Error(
                    `Token request failed (${response.status})`
                );
            }

            const data =
                await response.json() as TunnelTokenResponse;

            if (
                typeof data.token !== "string" ||
                !data.token ||
                data.tunnelId !== tunnelId
            ) {

                throw new Error("Invalid token response");
            }

            if (controller.signal.aborted) {
                return;
            }

            setToken(data.token);
            setTokenType(type);

            toast.success("Token retrieved successfully");

        } catch (error) {

            if (!controller.signal.aborted) {

                toast.error(
                    error instanceof Error
                        ? error.message
                        : "Unable to retrieve token"
                );
            }

        } finally {

            if (requestRef.current === controller) {
                setLoading(null);
            }
        }
    };

    return (
        <div className="space-y-4">

            {/* TOKEN MANAGEMENT */}

            <Card>

                <CardHeader>

                    <CardTitle className="flex items-center gap-2">

                        <KeyRound className="size-5" />

                        Tunnel Tokens

                    </CardTitle>

                </CardHeader>

                <CardContent className="space-y-4">

                    <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">

                        <ShieldAlert className="size-5 shrink-0 text-amber-500" />

                        <p className="text-sm text-muted-foreground">

                            Tunnel tokens are sensitive credentials.
                            Do not share them or store them in source code.
                            Retrieved tokens are cleared from this panel
                            after 60 seconds.

                        </p>

                    </div>

                    <div className="flex flex-wrap gap-2">

                        <Button
                            disabled={Boolean(loading)}
                            onClick={() =>
                                retrieveToken("installation")
                            }
                        >

                            {loading === "installation"
                                ? <Loader2 className="size-4 animate-spin" />
                                : <KeyRound className="size-4" />
                            }

                            Get Installation Token

                        </Button>

                        <Button
                            variant="outline"
                            disabled={Boolean(loading)}
                            onClick={() =>
                                retrieveToken("management")
                            }
                        >

                            {loading === "management" && (
                                <Loader2 className="size-4 animate-spin" />
                            )}

                            Get Management Token

                        </Button>

                    </div>

                    {token && (

                        <div className="space-y-2 rounded-lg border p-3">

                            <p className="text-sm font-medium">

                                {tokenType === "installation"
                                    ? "Installation Token"
                                    : "Management Token"
                                }

                            </p>

                            <div className="flex items-center gap-2">

                                <code className="min-w-0 flex-1 break-all text-xs">

                                    {visible
                                        ? token
                                        : "••••••••••••••••••••••••••••••••"
                                    }

                                </code>

                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Toggle token visibility"
                                    onClick={() => setVisible(!visible)}
                                >

                                    {visible
                                        ? <EyeOff className="size-4" />
                                        : <Eye className="size-4" />
                                    }

                                </Button>

                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Copy token"
                                    onClick={() => copySecret(token)}
                                >

                                    <Copy className="size-4" />

                                </Button>

                            </div>

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={clearToken}
                            >
                                Clear Token
                            </Button>

                        </div>

                    )}

                </CardContent>

            </Card>

            {/* INSTALLATION */}

            <Card>

                <CardHeader>

                    <CardTitle className="flex items-center gap-2">

                        <Terminal className="size-5" />

                        Install Cloudflared

                    </CardTitle>

                </CardHeader>

                <CardContent>

                    <Tabs defaultValue="docker">

                        <TabsList>

                            <TabsTrigger value="docker">

                                <Container className="size-4" />

                                Docker

                            </TabsTrigger>

                            <TabsTrigger value="compose">
                                Docker Compose
                            </TabsTrigger>

                            <TabsTrigger value="linux">
                                Linux
                            </TabsTrigger>

                        </TabsList>

                        <TabsContent
                            value="docker"
                            className="space-y-4 pt-4"
                        >

                            <p className="text-sm font-medium">
                                Step 1: Set the tunnel token
                            </p>

                            <CommandBlock
                                command={[
                                    'read -rs -p "Tunnel token: " TUNNEL_TOKEN',
                                    "echo",
                                    "export TUNNEL_TOKEN",
                                ].join("\n")}
                            />

                            <p className="text-sm font-medium">
                                Step 2: Start the container
                            </p>

                            <CommandBlock
                                command={getDockerCommand()}
                            />

                            <p className="text-sm font-medium">
                                Step 3: Check container logs
                            </p>

                            <CommandBlock
                                command={[
                                    "unset TUNNEL_TOKEN",
                                    "docker logs -f cloudflared",
                                ].join("\n")}
                            />

                        </TabsContent>

                        <TabsContent
                            value="compose"
                            className="space-y-4 pt-4"
                        >

                            <p className="text-sm font-medium">
                                compose.yaml
                            </p>

                            <CommandBlock
                                command={getDockerCompose()}
                            />

                            <p className="text-sm font-medium">
                                Start the service
                            </p>

                            <CommandBlock
                                command={[
                                    'read -rs -p "Tunnel token: " TUNNEL_TOKEN',
                                    "echo",
                                    "export TUNNEL_TOKEN",
                                    "docker compose up -d",
                                    "unset TUNNEL_TOKEN",
                                    "docker compose logs -f cloudflared",
                                ].join("\n")}
                            />

                        </TabsContent>

                        <TabsContent
                            value="linux"
                            className="space-y-4 pt-4"
                        >

                            <p className="text-sm text-muted-foreground">
                                Requires cloudflared to be installed
                                on the Linux server.
                            </p>

                            <CommandBlock
                                command="cloudflared --version"
                            />

                            <p className="text-sm font-medium">
                                Run tunnel in the foreground
                            </p>

                            <CommandBlock
                                command={[
                                    'read -rs -p "Tunnel token: " TUNNEL_TOKEN',
                                    "echo",
                                    "export TUNNEL_TOKEN",
                                    "cloudflared tunnel --no-autoupdate run",
                                    "unset TUNNEL_TOKEN",
                                ].join("\n")}
                            />

                        </TabsContent>

                    </Tabs>

                    <p className="mt-4 text-xs text-muted-foreground">

                        Docker host networking is intended for Linux VMs.
                        Users with Docker administrator access may inspect
                        container environment variables.

                    </p>

                </CardContent>

            </Card>

        </div>
    );
}