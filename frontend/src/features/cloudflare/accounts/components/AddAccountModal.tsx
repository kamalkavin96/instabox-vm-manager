import { useState } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
    Cloud,
    Eye,
    EyeOff,
    Loader2,
    Search,
    Plus,
    CheckCircle2,
    ArrowLeft,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    useDiscoverCloudflareAccountsMutation,
    useCreateCloudflareAccountMutation,
} from "../api/cloudflareAccountApi";

import {
    discoverAccountSchema,
    type DiscoverAccountForm,
} from "../schemas/account.schema";

import type {
    CloudflareDiscoveredAccount,
} from "../types/account.types";

import { getErrorMessage } from "../utils/account.utils";

interface AddAccountModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    registeredAccountIds?: string[];
}

export function AddAccountModal({
    open,
    onOpenChange,
    registeredAccountIds = [],
}: AddAccountModalProps) {

    const [showToken, setShowToken] = useState(false);

    const [mode, setMode] = useState<
        "discover" | "manual"
    >("discover");

    const [step, setStep] = useState<
        "token" | "accounts"
    >("token");

    const [accounts, setAccounts] = useState<
        CloudflareDiscoveredAccount[]
    >([]);

    const [selectedAccountId, setSelectedAccountId] =
        useState("");

    const [manualAccountId, setManualAccountId] =
        useState("");

    const [
        discoverAccounts,
        { isLoading: isDiscovering, reset: resetDiscover },
    ] = useDiscoverCloudflareAccountsMutation();

    const [
        createAccount,
        { isLoading: isCreating, reset: resetCreate },
    ] = useCreateCloudflareAccountMutation();

    const form = useForm<DiscoverAccountForm>({
        resolver: zodResolver(discoverAccountSchema),
        defaultValues: {
            apiToken: "",
        },
    });

    const busy = isDiscovering || isCreating;

    const resetModal = () => {
        form.reset();

        setShowToken(false);
        setMode("discover");
        setStep("token");
        setAccounts([]);
        setSelectedAccountId("");
        setManualAccountId("");

        resetDiscover();
        resetCreate();
    };

    const handleOpenChange = (nextOpen: boolean) => {
        if (busy) return;

        if (!nextOpen) {
            resetModal();
        }

        onOpenChange(nextOpen);
    };

    const registerAccount = async (
        accountId: string,
        apiToken: string
    ) => {
        if (!accountId.trim()) {
            toast.error("Account ID is required");
            return;
        }

        if (registeredAccountIds.includes(accountId.trim())) {
            toast.error("Account is already registered");
            return;
        }

        try {
            const account = await createAccount({
                accountId: accountId.trim(),
                apiToken: apiToken.trim(),
            }).unwrap();

            toast.success(
                `${account.name} registered successfully`
            );

            resetModal();
            onOpenChange(false);

        } catch (error) {
            toast.error(
                getErrorMessage(
                    error,
                    "Failed to register Cloudflare account"
                )
            );
        }
    };

    const handleDiscover = async (
        values: DiscoverAccountForm
    ) => {
        if (mode === "manual") {
            await registerAccount(
                manualAccountId,
                values.apiToken
            );

            return;
        }

        try {
            const result = await discoverAccounts({
                apiToken: values.apiToken,
            }).unwrap();

            setAccounts(result);

            const available = result.filter(
                (account) =>
                    !registeredAccountIds.includes(account.id)
            );

            setSelectedAccountId(
                available.length === 1
                    ? available[0].id
                    : ""
            );

            setStep("accounts");

        } catch (error) {
            toast.error(
                getErrorMessage(
                    error,
                    "Unable to discover accounts"
                )
            );
        }
    };

    const handleRegister = async () => {
        const valid = await form.trigger("apiToken");

        if (!valid) return;

        await registerAccount(
            selectedAccountId,
            form.getValues("apiToken")
        );
    };

    return (
        <Dialog
            open={open}
            onOpenChange={handleOpenChange}
        >
            <DialogContent className="sm:max-w-lg">

                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Cloud className="size-5 text-orange-500" />

                        Add Cloudflare Account
                    </DialogTitle>

                    <DialogDescription>
                        Register a Cloudflare account using
                        an API token.
                    </DialogDescription>
                </DialogHeader>

                {step === "token" ? (

                    <form
                        onSubmit={form.handleSubmit(handleDiscover)}
                        className="space-y-5"
                    >
                        <div className="grid grid-cols-2 gap-2">

                            <Button
                                type="button"
                                variant={
                                    mode === "discover"
                                        ? "default"
                                        : "outline"
                                }
                                disabled={busy}
                                onClick={() => setMode("discover")}
                            >
                                Discover
                            </Button>

                            <Button
                                type="button"
                                variant={
                                    mode === "manual"
                                        ? "default"
                                        : "outline"
                                }
                                disabled={busy}
                                onClick={() => setMode("manual")}
                            >
                                Manual
                            </Button>

                        </div>

                        {mode === "manual" && (
                            <div className="space-y-2">
                                <Label htmlFor="manual-account-id">
                                    Account ID
                                </Label>

                                <Input
                                    id="manual-account-id"
                                    value={manualAccountId}
                                    onChange={(event) =>
                                        setManualAccountId(
                                            event.target.value
                                        )
                                    }
                                    placeholder="Enter Cloudflare account ID"
                                    disabled={busy}
                                    required
                                />
                            </div>
                        )}

                        <div className="space-y-2">

                            <Label htmlFor="cloudflare-api-token">
                                API Token
                            </Label>

                            <div className="relative">

                                <Input
                                    id="cloudflare-api-token"
                                    type={showToken ? "text" : "password"}
                                    placeholder="Enter Cloudflare API token"
                                    className="pr-10"
                                    autoComplete="off"
                                    spellCheck={false}
                                    disabled={busy}
                                    {...form.register("apiToken")}
                                />

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="absolute right-0 top-0"
                                    aria-label={
                                        showToken
                                            ? "Hide token"
                                            : "Show token"
                                    }
                                    onClick={() =>
                                        setShowToken(!showToken)
                                    }
                                >
                                    {showToken
                                        ? <EyeOff className="size-4" />
                                        : <Eye className="size-4" />
                                    }
                                </Button>

                            </div>

                            {form.formState.errors.apiToken && (
                                <p className="text-sm text-destructive">
                                    {
                                        form.formState.errors
                                            .apiToken.message
                                    }
                                </p>
                            )}

                            <p className="text-xs text-muted-foreground">
                                The token will be stored by the backend.
                                It will not be saved in browser storage.
                            </p>

                        </div>

                        <div className="rounded-lg border bg-muted/40 p-3">
                            <p className="text-sm font-medium">
                                Required permissions
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                                Account Settings Read and the relevant
                                Workers, Tunnel, Zone and DNS permissions.
                            </p>
                        </div>

                        <DialogFooter>

                            <Button
                                type="button"
                                variant="outline"
                                disabled={busy}
                                onClick={() => handleOpenChange(false)}
                            >
                                Cancel
                            </Button>

                            <Button
                                type="submit"
                                disabled={busy}
                            >
                                {busy ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : mode === "discover" ? (
                                    <Search className="size-4" />
                                ) : (
                                    <Plus className="size-4" />
                                )}

                                {mode === "discover"
                                    ? "Discover Accounts"
                                    : "Register Account"
                                }
                            </Button>

                        </DialogFooter>

                    </form>

                ) : (

                    <div className="space-y-4">

                        <p className="text-sm font-medium">
                            Select an account
                        </p>

                        <div className="max-h-80 space-y-2 overflow-y-auto">

                            {accounts.length === 0 && (
                                <div className="rounded-lg border p-6 text-center">
                                    <p className="text-sm text-muted-foreground">
                                        No accessible accounts found.
                                        Try manual registration.
                                    </p>
                                </div>
                            )}

                            {accounts.map((account) => {

                                const registered =
                                    registeredAccountIds.includes(
                                        account.id
                                    );

                                const selected =
                                    selectedAccountId === account.id;

                                return (
                                    <button
                                        key={account.id}
                                        type="button"
                                        disabled={registered || busy}
                                        aria-pressed={selected}
                                        onClick={() =>
                                            setSelectedAccountId(
                                                account.id
                                            )
                                        }
                                        className={`flex w-full items-center
                                            gap-3 rounded-lg border p-3
                                            text-left transition-colors
                                            disabled:opacity-50
                                            ${
                                                selected
                                                    ? "border-primary bg-primary/5"
                                                    : "hover:bg-muted/50"
                                            }`}
                                    >

                                        <div className="rounded-lg bg-orange-500/10 p-2">
                                            <Cloud className="size-5 text-orange-500" />
                                        </div>

                                        <div className="min-w-0 flex-1">

                                            <p className="truncate text-sm font-medium">
                                                {account.name}
                                            </p>

                                            <p className="truncate font-mono text-xs text-muted-foreground">
                                                {account.id}
                                            </p>

                                        </div>

                                        {registered ? (
                                            <Badge variant="secondary">
                                                Registered
                                            </Badge>
                                        ) : selected ? (
                                            <CheckCircle2 className="size-5 text-primary" />
                                        ) : null}

                                    </button>
                                );
                            })}

                        </div>

                        <DialogFooter>

                            <Button
                                variant="outline"
                                disabled={busy}
                                onClick={() => {
                                    setStep("token");
                                    setSelectedAccountId("");
                                }}
                            >
                                <ArrowLeft className="size-4" />
                                Back
                            </Button>

                            <Button
                                disabled={
                                    !selectedAccountId || busy
                                }
                                onClick={handleRegister}
                            >
                                {isCreating ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : (
                                    <Plus className="size-4" />
                                )}

                                Register Account
                            </Button>

                        </DialogFooter>

                    </div>
                )}

            </DialogContent>
        </Dialog>
    );
}