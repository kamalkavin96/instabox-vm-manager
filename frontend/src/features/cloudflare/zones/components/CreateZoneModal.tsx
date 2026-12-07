import { useEffect, useState } from "react";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Globe, Loader2 } from "lucide-react";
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
    useCreateCloudflareZoneMutation,
} from "../api/cloudflareZoneApi";

import {
    createZoneSchema,
    type CreateZoneFormValues,
} from "../schemas/zone.schema";

import {
    ZONE_TYPE_OPTIONS,
    getErrorMessage,
} from "../utils/zone.utils";

import type {
    CloudflareZone,
} from "../types/zone.types";

interface CreateZoneModalProps {

    open: boolean;

    onOpenChange: (open: boolean) => void;

    accountId?: string;

    onCreated?: (zone: CloudflareZone) => void;
}

export function CreateZoneModal({

    open,
    onOpenChange,
    accountId,
    onCreated,

}: CreateZoneModalProps) {

    const [selectedAccount, setSelectedAccount] =
        useState(accountId ?? "");

    const accountsQuery =
        useGetCloudflareAccountsQuery(undefined, {
            skip: !open,
        });

    const accounts = accountsQuery.data ?? [];

    const [
        createZone,
        { isLoading },
    ] = useCreateCloudflareZoneMutation();

    const {
        register,
        control,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<CreateZoneFormValues>({

        resolver: zodResolver(createZoneSchema),

        defaultValues: {
            name: "",
            type: "full",
        },

    });

    useEffect(() => {

        if (open) {

            reset({
                name: "",
                type: "full",
            });

            setSelectedAccount(accountId ?? "");
        }

    }, [open, accountId, reset]);

    const onSubmit = async (
        values: CreateZoneFormValues
    ) => {

        if (!selectedAccount) {

            toast.error("Select a Cloudflare account");

            return;
        }

        try {

            const zone = await createZone({

                accountId: selectedAccount,

                body: {
                    name: values.name,
                    type: values.type,
                },

            }).unwrap();

            toast.success("Zone created successfully");

            onOpenChange(false);

            onCreated?.(zone);

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to create zone"
                )
            );
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!isLoading) onOpenChange(value);
            }}
        >

            <DialogContent className="sm:max-w-[500px]">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">

                        <Globe className="size-5 text-orange-500" />

                        Add Cloudflare Zone

                    </DialogTitle>

                    <DialogDescription>

                        Add a domain to your Cloudflare account.

                    </DialogDescription>

                </DialogHeader>

                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-5"
                >

                    <div className="space-y-2">

                        <Label>Cloudflare Account</Label>

                        <Select
                            value={selectedAccount}
                            onValueChange={setSelectedAccount}
                            disabled={
                                isLoading ||
                                accountsQuery.isFetching ||
                                Boolean(accountId)
                            }
                        >

                            <SelectTrigger className="w-full">

                                <SelectValue placeholder="Select account" />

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

                        {accountsQuery.isError && (

                            <p className="text-sm text-destructive">
                                Unable to load accounts.
                            </p>

                        )}

                    </div>

                    <div className="space-y-2">

                        <Label htmlFor="domain-name">
                            Domain Name
                        </Label>

                        <Input
                            id="domain-name"
                            placeholder="example.com"
                            disabled={isLoading}
                            {...register("name")}
                        />

                        {errors.name && (

                            <p className="text-sm text-destructive">
                                {errors.name.message}
                            </p>

                        )}

                    </div>

                    <div className="space-y-2">

                        <Label>Zone Type</Label>

                        <Controller
                            name="type"
                            control={control}
                            render={({ field }) => (

                                <Select
                                    value={field.value}
                                    onValueChange={field.onChange}
                                    disabled={isLoading}
                                >

                                    <SelectTrigger className="w-full">

                                        <SelectValue />

                                    </SelectTrigger>

                                    <SelectContent>

                                        {ZONE_TYPE_OPTIONS.map((option) => (

                                            <SelectItem
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </SelectItem>

                                        ))}

                                    </SelectContent>

                                </Select>

                            )}
                        />

                    </div>

                    <div className="rounded-lg border bg-muted/40 p-3">

                        <p className="text-sm font-medium">
                            Domain Activation
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">

                            Full DNS setup normally requires updating
                            the domain's nameservers at your registrar.
                            Adding a zone does not purchase a domain.

                            Some zone types require an eligible plan.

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
                                accountsQuery.isError
                            }
                        >

                            {isLoading && (
                                <Loader2 className="size-4 animate-spin" />
                            )}

                            Add Zone

                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>

        </Dialog>
    );
}