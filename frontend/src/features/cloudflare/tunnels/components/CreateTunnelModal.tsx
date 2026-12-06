import { useEffect } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
    Loader2,
    Network,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    useGetCloudflareAccountsQuery,
} from "../../accounts/api/cloudflareAccountApi";

import {
    useCreateCloudflareTunnelMutation,
} from "../api/cloudflareTunnelApi";

import {
    tunnelNameSchema,
    type TunnelNameFormValues,
} from "../schemas/tunnel.schema";

import {
    getErrorMessage,
} from "../utils/tunnel.utils";

import type {
    CloudflareTunnel,
} from "../types/tunnel.types";

import { useState } from "react";

interface CreateTunnelModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    accountId?: string;
    onCreated?: (tunnel: CloudflareTunnel) => void;
}

export function CreateTunnelModal({

    open,
    onOpenChange,
    accountId,
    onCreated,

}: CreateTunnelModalProps) {

    const [selectedAccount, setSelectedAccount] =
        useState(accountId ?? "");

    const {
        data: accounts = [],
        isLoading: loadingAccounts,
        isError: accountsError,
    } = useGetCloudflareAccountsQuery(undefined, {
        skip: !open,
    });

    const [
        createTunnel,
        { isLoading },
    ] = useCreateCloudflareTunnelMutation();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<TunnelNameFormValues>({

        resolver: zodResolver(tunnelNameSchema),

        defaultValues: {
            name: "",
        },

    });

    useEffect(() => {

        if (open) {
            reset({ name: "" });
            setSelectedAccount(accountId ?? "");
        }

    }, [open, accountId, reset]);

    const onSubmit = async (
        values: TunnelNameFormValues
    ) => {

        if (!selectedAccount) {
            toast.error("Select a Cloudflare account");
            return;
        }

        try {

            const tunnel = await createTunnel({

                accountId: selectedAccount,

                body: {
                    name: values.name,
                },

            }).unwrap();

            toast.success("Tunnel created successfully");

            onOpenChange(false);

            onCreated?.(tunnel);

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to create tunnel"
                )
            );
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!isLoading) {
                    onOpenChange(value);
                }
            }}
        >
            <DialogContent className="sm:max-w-[480px]">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">

                        <Network className="size-5 text-orange-500" />

                        Create Cloudflare Tunnel

                    </DialogTitle>

                    <DialogDescription>
                        Create a remotely managed tunnel
                        in your Cloudflare account.
                    </DialogDescription>

                </DialogHeader>

                <form
                    className="space-y-5"
                    onSubmit={handleSubmit(onSubmit)}
                >

                    <div className="space-y-2">

                        <Label>Cloudflare Account</Label>

                        <Select
                            value={selectedAccount}
                            onValueChange={setSelectedAccount}
                            disabled={
                                loadingAccounts ||
                                isLoading ||
                                accountsError ||
                                Boolean(accountId)
                            }
                        >

                            <SelectTrigger className="w-full">

                                <SelectValue
                                    placeholder={
                                        loadingAccounts
                                            ? "Loading accounts..."
                                            : "Select account"
                                    }
                                />

                            </SelectTrigger>

                            <SelectContent>

                                {accounts.map((account) => (

                                    <SelectItem
                                        key={account.accountId}
                                        value={account.accountId}
                                    >
                                        {account.name}
                                    </SelectItem>

                                ))}

                            </SelectContent>

                        </Select>

                        {accountsError && (
                            <p className="text-sm text-destructive">
                                Unable to load accounts.
                            </p>
                        )}

                    </div>

                    <div className="space-y-2">

                        <Label htmlFor="tunnel-name">
                            Tunnel Name
                        </Label>

                        <Input
                            id="tunnel-name"
                            placeholder="instabox-vm-8"
                            disabled={isLoading}
                            {...register("name")}
                        />

                        {errors.name && (

                            <p className="text-sm text-destructive">
                                {errors.name.message}
                            </p>

                        )}

                    </div>

                    <div className="rounded-lg border bg-muted/40 p-3">

                        <p className="text-sm font-medium">
                            Remotely managed
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                            Tunnel configuration will be managed
                            through the Cloudflare API.
                        </p>

                    </div>

                    <DialogFooter>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={isLoading}
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={
                                isLoading ||
                                !selectedAccount ||
                                accountsError
                            }
                        >

                            {isLoading && (
                                <Loader2 className="size-4 animate-spin" />
                            )}

                            Create Tunnel

                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>

        </Dialog>
    );
}