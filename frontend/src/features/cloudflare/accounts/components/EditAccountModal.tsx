import { useEffect, useState } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
    Eye,
    EyeOff,
    KeyRound,
    Loader2,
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
    useUpdateCloudflareAccountMutation,
} from "../api/cloudflareAccountApi";

import {
    updateAccountSchema,
    type UpdateAccountForm,
} from "../schemas/account.schema";

import type {
    CloudflareAccount,
} from "../types/account.types";

import { getErrorMessage } from "../utils/account.utils";

interface EditAccountModalProps {
    account: CloudflareAccount;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function EditAccountModal({
    account,
    open,
    onOpenChange,
}: EditAccountModalProps) {

    const [showToken, setShowToken] = useState(false);

    const [
        updateAccount,
        { isLoading, reset: resetMutation },
    ] = useUpdateCloudflareAccountMutation();

    const form = useForm<UpdateAccountForm>({
        resolver: zodResolver(updateAccountSchema),
        defaultValues: {
            apiToken: "",
        },
    });

    const { reset } = form;

    useEffect(() => {
        if (!open) {
            reset();
            setShowToken(false);
            resetMutation();
        }
    }, [open, reset, resetMutation]);

    const onSubmit = async (
        values: UpdateAccountForm
    ) => {
        try {
            await updateAccount({
                accountId: account.accountId,
                apiToken: values.apiToken,
            }).unwrap();

            toast.success("API token updated successfully");

            reset();
            resetMutation();

            onOpenChange(false);

        } catch (error) {
            toast.error(
                getErrorMessage(
                    error,
                    "Failed to update API token"
                )
            );
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!isLoading) {
                    onOpenChange(nextOpen);
                }
            }}
        >
            <DialogContent className="sm:max-w-md">

                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <KeyRound className="size-5" />
                        Update API Token
                    </DialogTitle>

                    <DialogDescription>
                        Update credentials for {account.name}.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-4"
                >

                    <div className="space-y-2">

                        <Label>Account</Label>

                        <Input
                            value={account.name}
                            disabled
                        />

                    </div>

                    <div className="space-y-2">

                        <Label htmlFor="new-api-token">
                            New API Token
                        </Label>

                        <div className="relative">

                            <Input
                                id="new-api-token"
                                type={showToken ? "text" : "password"}
                                placeholder="Enter new API token"
                                className="pr-10"
                                autoComplete="off"
                                spellCheck={false}
                                disabled={isLoading}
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
                            The backend validates the new token
                            before replacing the existing token.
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
                            disabled={isLoading}
                        >
                            {isLoading && (
                                <Loader2 className="size-4 animate-spin" />
                            )}

                            Update Token
                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>
        </Dialog>
    );
}