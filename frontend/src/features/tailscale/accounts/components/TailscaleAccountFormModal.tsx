import { useEffect, useState } from "react";

import { Loader2, ShieldCheck } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from "@/components/ui/dialog";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import { tailscaleCredentialApi }
    from "../api/tailscaleCredentialApi";

import type {
    TailscaleAccount,
    TailscaleAccountRequest,
    TailscaleAuthenticationType,
} from "../types/tailscaleAccount.types";

interface Props {

    open: boolean;

    account?: TailscaleAccount;

    onClose: () => void;

    onSuccess: () => void;
}

const initialForm: TailscaleAccountRequest = {

    accountName: "",

    tailnet: "",

    authenticationType: "API_TOKEN",

    apiToken: "",

    oauthClientId: "",

    oauthClientSecret: "",
};

export default function TailscaleAccountFormModal({

    open,
    account,
    onClose,
    onSuccess,

}: Props) {

    const [form, setForm] =
        useState<TailscaleAccountRequest>(initialForm);

    const [loading, setLoading] = useState(false);

    const [verified, setVerified] = useState(false);

    useEffect(() => {

        if (open) {

            setForm({
                ...initialForm,
                accountName: account?.accountName ?? "",
                tailnet: account?.tailnet ?? "",
                authenticationType:
                    account?.authenticationType ?? "API_TOKEN",
            });

            setVerified(false);
        }

    }, [open, account]);

    const update = (
        field: keyof TailscaleAccountRequest,
        value: string
    ) => {

        setForm(previous => ({
            ...previous,
            [field]: value,
        }));

        setVerified(false);
    };

    const valid =
        Boolean(form.accountName.trim()) &&
        Boolean(form.tailnet.trim()) &&
        form.tailnet !== "-" &&
        (
            form.authenticationType === "API_TOKEN"
                ? Boolean(form.apiToken?.trim())
                : Boolean(
                    form.oauthClientId?.trim() &&
                    form.oauthClientSecret?.trim()
                )
        );

    const getPayload = (): TailscaleAccountRequest => ({

        accountName: form.accountName.trim(),

        tailnet: form.tailnet.trim(),

        authenticationType: form.authenticationType,

        ...(form.authenticationType === "API_TOKEN"
            ? {
                apiToken: form.apiToken,
            }
            : {
                oauthClientId: form.oauthClientId,
                oauthClientSecret: form.oauthClientSecret,
            }),
    });

    const verify = async () => {

        setLoading(true);

        try {

            const result =
                await tailscaleCredentialApi.verify(
                    getPayload()
                );

            setVerified(result.verified);

            toast.success(
                `Verified. ${result.deviceCount} devices found.`
            );

        } catch (error) {

            setVerified(false);

            toast.error(
                error instanceof Error
                    ? error.message
                    : "Verification failed"
            );

        } finally {

            setLoading(false);
        }
    };

    const save = async () => {

        setLoading(true);

        try {

            if (account) {

                await tailscaleCredentialApi.update(
                    account.id,
                    getPayload()
                );

            } else {

                await tailscaleCredentialApi.create(
                    getPayload()
                );
            }

            toast.success(
                account
                    ? "Account updated"
                    : "Account registered"
            );

            setForm(initialForm);

            setVerified(false);

            onSuccess();

            onClose();

        } catch (error) {

            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to save account"
            );

        } finally {

            setLoading(false);
        }
    };

    return (

        <Dialog
            open={open}
            onOpenChange={(value) => {

                if (!value && !loading) {

                    setForm(initialForm);

                    setVerified(false);

                    onClose();
                }
            }}
        >

            <DialogContent className="sm:max-w-lg">

                <DialogHeader>

                    <DialogTitle>
                        {account
                            ? "Edit Tailscale Account"
                            : "Add Tailscale Account"}
                    </DialogTitle>

                    <DialogDescription>
                        Register an existing Tailnet using
                        API token or OAuth credentials.
                    </DialogDescription>

                </DialogHeader>

                <div className="space-y-4">

                    <div className="space-y-2">

                        <Label>Account Name</Label>

                        <Input
                            value={form.accountName}
                            disabled={loading}
                            placeholder="Personal Tailscale"
                            onChange={event =>
                                update(
                                    "accountName",
                                    event.target.value
                                )
                            }
                        />

                    </div>

                    <div className="space-y-2">

                        <Label>Tailnet Identifier</Label>

                        <Input
                            value={form.tailnet}
                            disabled={Boolean(account) || loading}
                            placeholder="example.com"
                            onChange={event =>
                                update(
                                    "tailnet",
                                    event.target.value
                                )
                            }
                        />

                    </div>

                    <div className="space-y-2">

                        <Label>Authentication Type</Label>

                        <Select
                            value={form.authenticationType}
                            disabled={loading}
                            onValueChange={value =>
                                update(
                                    "authenticationType",
                                    value as TailscaleAuthenticationType
                                )
                            }
                        >

                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>

                            <SelectContent>

                                <SelectItem value="API_TOKEN">
                                    API Access Token
                                </SelectItem>

                                <SelectItem value="OAUTH_CLIENT">
                                    OAuth Client
                                </SelectItem>

                            </SelectContent>

                        </Select>

                    </div>

                    {form.authenticationType === "API_TOKEN" ? (

                        <div className="space-y-2">

                            <Label>API Access Token</Label>

                            <Input
                                type="password"
                                autoComplete="off"
                                disabled={loading}
                                value={form.apiToken}
                                placeholder="tskey-api-..."
                                onChange={event =>
                                    update(
                                        "apiToken",
                                        event.target.value
                                    )
                                }
                            />

                        </div>

                    ) : (

                        <>

                            <div className="space-y-2">

                                <Label>OAuth Client ID</Label>

                                <Input
                                    value={form.oauthClientId}
                                    disabled={loading}
                                    autoComplete="off"
                                    onChange={event =>
                                        update(
                                            "oauthClientId",
                                            event.target.value
                                        )
                                    }
                                />

                            </div>

                            <div className="space-y-2">

                                <Label>OAuth Client Secret</Label>

                                <Input
                                    type="password"
                                    autoComplete="off"
                                    disabled={loading}
                                    value={form.oauthClientSecret}
                                    onChange={event =>
                                        update(
                                            "oauthClientSecret",
                                            event.target.value
                                        )
                                    }
                                />

                            </div>

                        </>
                    )}

                    {verified && (

                        <div className="flex items-center gap-2
                            rounded-md border border-green-500/30
                            bg-green-500/10 p-3 text-sm text-green-600">

                            <ShieldCheck className="size-4" />

                            Credentials verified successfully

                        </div>

                    )}

                </div>

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={!valid || loading}
                        onClick={verify}
                    >
                        Verify
                    </Button>

                    <Button
                        disabled={!verified || loading}
                        onClick={save}
                    >

                        {loading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        {account ? "Update" : "Register"}

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}