import { useEffect, useState } from "react";

import {
    KeyRound,
    Copy,
    Eye,
    EyeOff,
    Loader2,
    AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";
import { useDispatch } from "react-redux";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import { useGetTailscaleAccountsQuery }
    from "../../accounts";

import { createTailscaleAuthKey }
    from "../api/tailscaleAuthKeySecretApi";

import { tailscaleAuthKeyApi }
    from "../api/tailscaleAuthKeyApi";

import type {
    AuthKeyCreateRequest,
    AuthKeyCreatedResponse,
} from "../types/authKey.types";

interface Props {
    open: boolean;
    accountId?: number;
    onClose: () => void;
}

const INITIAL_FORM: AuthKeyCreateRequest = {
    description: "",
    reusable: false,
    ephemeral: false,
    preauthorized: false,
    expiryDays: 30,
    tags: [],
};

export default function CreateAuthKeyModal({
    open,
    accountId,
    onClose,
}: Props) {

    const dispatch = useDispatch();

    const { data: accounts = [] } =
        useGetTailscaleAccountsQuery(undefined, {
            skip: !open,
        });

    const [selectedAccount, setSelectedAccount] =
        useState("");

    const [form, setForm] =
        useState<AuthKeyCreateRequest>(INITIAL_FORM);

    const [tagInput, setTagInput] = useState("");

    const [loading, setLoading] = useState(false);

    const [result, setResult] =
        useState<AuthKeyCreatedResponse | null>(null);

    const [showSecret, setShowSecret] =
        useState(false);

    useEffect(() => {

        if (open) {

            setSelectedAccount(
                accountId ? String(accountId) : ""
            );

            setForm({ ...INITIAL_FORM });

            setTagInput("");

            setResult(null);

            setShowSecret(false);
        }

    }, [open, accountId]);

    const selected = accounts.find(
        account => String(account.id) === selectedAccount
    );

    const tags = Array.from(
        new Set(
            tagInput
                .split(",")
                .map(tag => tag.trim())
                .filter(Boolean)
        )
    );

    const validTags = tags.every(
        tag => /^tag:[a-zA-Z0-9-]+$/.test(tag)
    );

    const valid =
        Boolean(selected) &&
        form.description.length <= 50 &&
        Number.isInteger(form.expiryDays) &&
        form.expiryDays >= 1 &&
        form.expiryDays <= 90 &&
        validTags &&
        tags.length <= 100 &&
        (
            selected?.authenticationType !== "OAUTH_CLIENT" ||
            tags.length > 0
        );

    const update = <K extends keyof AuthKeyCreateRequest,>(
        key: K,
        value: AuthKeyCreateRequest[K]
    ) => {

        setForm(previous => ({
            ...previous,
            [key]: value,
        }));
    };

    const generate = async () => {

        if (!valid || loading || result) return;

        if (
            (form.reusable || form.preauthorized) &&
            !window.confirm(
                "Generate a reusable or preauthorized authentication key?"
            )
        ) return;

        setLoading(true);

        try {

            const response = await createTailscaleAuthKey(
                Number(selectedAccount),
                {
                    ...form,
                    tags,
                }
            );

            setResult(response);

            dispatch(
                tailscaleAuthKeyApi.util.invalidateTags([
                    "TailscaleAuthKey",
                ])
            );

            if (response.metadataSaved) {

                toast.success("Auth key generated");

            } else {

                toast.warning(
                    "Key generated, but local metadata could not be saved"
                );
            }

        } catch {

            toast.error(
                "Key generation failed. Check permissions and existing keys before retrying."
            );

        } finally {

            setLoading(false);
        }
    };

    const copySecret = async () => {

        if (!result) return;

        try {

            await navigator.clipboard.writeText(
                result.authKey
            );

            toast.success("Auth key copied");

        } catch {

            toast.error("Unable to copy auth key");
        }
    };

    const close = () => {

        if (loading) return;

        if (
            result &&
            !window.confirm(
                "Close this dialog? The auth key cannot be displayed again."
            )
        ) return;

        setResult(null);

        setShowSecret(false);

        onClose();
    };

    return (
        <Dialog
            open={open}
            onOpenChange={value => {
                if (!value) close();
            }}
        >
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">
                        <KeyRound className="size-5" />

                        {result
                            ? "Auth Key Generated"
                            : "Generate Auth Key"}
                    </DialogTitle>

                    <DialogDescription>
                        {result
                            ? "Save this secret securely before closing."
                            : "Create an authentication key for registering devices."}
                    </DialogDescription>

                </DialogHeader>

                {result ? (

                    <div className="space-y-4">

                        <div className="flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">

                            <AlertTriangle className="size-5 shrink-0 text-amber-600" />

                            <div className="text-sm">

                                <p className="font-semibold">
                                    One-time secret
                                </p>

                                <p className="mt-1">
                                    This key cannot be retrieved again.
                                    Store it securely.
                                </p>

                            </div>

                        </div>

                        <div className="flex gap-2">

                            <Input
                                readOnly
                                autoComplete="off"
                                spellCheck={false}
                                type={showSecret ? "text" : "password"}
                                value={result.authKey}
                                className="font-mono"
                            />

                            <Button
                                variant="outline"
                                size="icon"
                                onClick={() =>
                                    setShowSecret(previous => !previous)
                                }
                            >
                                {showSecret
                                    ? <EyeOff className="size-4" />
                                    : <Eye className="size-4" />}
                            </Button>

                            <Button
                                variant="outline"
                                size="icon"
                                onClick={copySecret}
                            >
                                <Copy className="size-4" />
                            </Button>

                        </div>

                        {!result.metadataSaved && (
                            <p className="text-sm text-amber-600">
                                The key was created remotely.
                                Synchronize auth keys to recover its metadata.
                            </p>
                        )}

                        <Button
                            className="w-full"
                            onClick={copySecret}
                        >
                            <Copy className="size-4" />
                            Copy Auth Key
                        </Button>

                    </div>

                ) : (

                    <div className="space-y-5">

                        <div className="space-y-2">

                            <Label>Tailscale Account</Label>

                            <Select
                                value={selectedAccount}
                                disabled={loading}
                                onValueChange={setSelectedAccount}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select account" />
                                </SelectTrigger>

                                <SelectContent>

                                    {accounts.map(account => (

                                        <SelectItem
                                            key={account.id}
                                            value={String(account.id)}
                                        >
                                            {account.accountName}
                                        </SelectItem>

                                    ))}

                                </SelectContent>
                            </Select>

                        </div>

                        <div className="space-y-2">

                            <Label>Description</Label>

                            <Input
                                maxLength={50}
                                disabled={loading}
                                value={form.description}
                                placeholder="Production Server"
                                onChange={event =>
                                    update("description", event.target.value)
                                }
                            />

                        </div>

                        <div className="space-y-2">

                            <Label>Expiration (Days)</Label>

                            <Input
                                type="number"
                                min={1}
                                max={90}
                                disabled={loading}
                                value={form.expiryDays}
                                onChange={event =>
                                    update(
                                        "expiryDays",
                                        Number(event.target.value)
                                    )
                                }
                            />

                            <p className="text-xs text-muted-foreground">
                                Between 1 and 90 days.
                            </p>

                        </div>

                        <div className="space-y-3">

                            <Option
                                title="Reusable"
                                description="Allow multiple devices to use this key."
                                checked={form.reusable}
                                disabled={loading}
                                onChange={value =>
                                    update("reusable", value)
                                }
                            />

                            <Option
                                title="Ephemeral"
                                description="Register temporary devices that are removed after going offline."
                                checked={form.ephemeral}
                                disabled={loading}
                                onChange={value =>
                                    update("ephemeral", value)
                                }
                            />

                            <Option
                                title="Preauthorized"
                                description="Automatically approve devices registered using this key."
                                checked={form.preauthorized}
                                disabled={loading}
                                onChange={value =>
                                    update("preauthorized", value)
                                }
                            />

                        </div>

                        <div className="space-y-2">

                            <Label>Device Tags</Label>

                            <Input
                                disabled={loading}
                                value={tagInput}
                                placeholder="tag:server, tag:database"
                                onChange={event =>
                                    setTagInput(event.target.value)
                                }
                            />

                            <p className="text-xs text-muted-foreground">
                                Enter comma-separated tags defined in your Tailnet policy.
                            </p>

                            {selected?.authenticationType === "OAUTH_CLIENT" && (
                                <p className="text-xs text-amber-600">
                                    OAuth clients require permitted device tags.
                                </p>
                            )}

                        </div>

                    </div>

                )}

                <DialogFooter>

                    {result ? (

                        <Button onClick={close}>
                            Done
                        </Button>

                    ) : (

                        <>
                            <Button
                                variant="outline"
                                disabled={loading}
                                onClick={close}
                            >
                                Cancel
                            </Button>

                            <Button
                                disabled={!valid || loading}
                                onClick={generate}
                            >
                                {loading
                                    ? <Loader2 className="size-4 animate-spin" />
                                    : <KeyRound className="size-4" />}

                                Generate Key
                            </Button>
                        </>

                    )}

                </DialogFooter>

            </DialogContent>
        </Dialog>
    );
}

function Option({
    title,
    description,
    checked,
    disabled,
    onChange,
}: {
    title: string;
    description: string;
    checked: boolean;
    disabled?: boolean;
    onChange: (value: boolean) => void;
}) {

    return (
        <label className="flex items-center justify-between gap-4 rounded-lg border p-4">

            <div>
                <p className="text-sm font-medium">
                    {title}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                    {description}
                </p>
            </div>

            <Switch
                checked={checked}
                disabled={disabled}
                onCheckedChange={onChange}
            />

        </label>
    );
}