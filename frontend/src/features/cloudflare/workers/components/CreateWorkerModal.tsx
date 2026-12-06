import { useEffect } from "react";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
    Code2,
    Loader2,
    Plus,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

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
    useCreateCloudflareWorkerMutation,
} from "../api/cloudflareWorkerApi";

import {
    createWorkerSchema,
    type CreateWorkerForm,
} from "../schemas/worker.schema";

import type {
    CloudflareWorker,
} from "../types/worker.types";

import {
    parseTags,
    getErrorMessage,
} from "../utils/worker.utils";

interface CreateWorkerModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    accountId?: string;
    onCreated?: (worker: CloudflareWorker) => void;
}

export function CreateWorkerModal({
    open,
    onOpenChange,
    accountId,
    onCreated,
}: CreateWorkerModalProps) {

    const { data: accounts = [] } =
        useGetCloudflareAccountsQuery();

    const [
        createWorker,
        { isLoading },
    ] = useCreateCloudflareWorkerMutation();

    const form = useForm<CreateWorkerForm>({
        resolver: zodResolver(createWorkerSchema),

        defaultValues: {
            accountId: accountId ?? "",
            name: "",
            logpush: false,
            observabilityEnabled: true,
            tags: "",
        },
    });

    const { reset } = form;

    useEffect(() => {
        if (open) {
            reset({
                accountId: accountId ?? "",
                name: "",
                logpush: false,
                observabilityEnabled: true,
                tags: "",
            });
        }
    }, [open, accountId, reset]);

    const onSubmit = async (
        values: CreateWorkerForm
    ) => {
        try {
            const worker = await createWorker({
                accountId: values.accountId,

                body: {
                    name: values.name,
                    logpush: values.logpush,
                    tags: parseTags(values.tags),

                    observability: {
                        enabled: values.observabilityEnabled,
                    },
                },
            }).unwrap();

            toast.success("Worker created successfully");

            reset();
            onOpenChange(false);
            onCreated?.(worker);

        } catch (error) {
            toast.error(
                getErrorMessage(error, "Failed to create Worker")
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
            <DialogContent className="sm:max-w-lg">

                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Code2 className="size-5 text-orange-500" />
                        Create Worker
                    </DialogTitle>

                    <DialogDescription>
                        Create a Worker in your Cloudflare account.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-5"
                >

                    <div className="space-y-2">

                        <Label>Cloudflare Account</Label>

                        <Controller
                            control={form.control}
                            name="accountId"
                            render={({ field }) => (
                                <Select
                                    value={field.value}
                                    onValueChange={field.onChange}
                                    disabled={isLoading}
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
                            )}
                        />

                        <p className="text-xs text-destructive">
                            {form.formState.errors.accountId?.message}
                        </p>

                    </div>

                    <div className="space-y-2">

                        <Label htmlFor="worker-name">
                            Worker Name
                        </Label>

                        <Input
                            id="worker-name"
                            placeholder="cloud-manager-api"
                            disabled={isLoading}
                            {...form.register("name")}
                        />

                        <p className="text-xs text-destructive">
                            {form.formState.errors.name?.message}
                        </p>

                    </div>

                    <div className="space-y-2">

                        <Label htmlFor="worker-tags">Tags</Label>

                        <Input
                            id="worker-tags"
                            placeholder="production, api, backend"
                            disabled={isLoading}
                            {...form.register("tags")}
                        />

                        <p className="text-xs text-muted-foreground">
                            Separate tags using commas.
                        </p>

                    </div>

                    <div className="flex items-center justify-between rounded-lg border p-3">

                        <div>
                            <Label>Observability</Label>

                            <p className="text-xs text-muted-foreground">
                                Enable Worker observability.
                            </p>
                        </div>

                        <Controller
                            control={form.control}
                            name="observabilityEnabled"
                            render={({ field }) => (
                                <Switch
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                    disabled={isLoading}
                                    aria-label="Observability"
                                />
                            )}
                        />

                    </div>

                    <div className="flex items-center justify-between rounded-lg border p-3">

                        <div>
                            <Label>Logpush</Label>

                            <p className="text-xs text-muted-foreground">
                                Enable Logpush where supported.
                            </p>
                        </div>

                        <Controller
                            control={form.control}
                            name="logpush"
                            render={({ field }) => (
                                <Switch
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                    disabled={isLoading}
                                    aria-label="Logpush"
                                />
                            )}
                        />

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
                            disabled={isLoading}
                        >
                            {isLoading
                                ? <Loader2 className="size-4 animate-spin" />
                                : <Plus className="size-4" />
                            }

                            Create Worker
                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>
        </Dialog>
    );
}