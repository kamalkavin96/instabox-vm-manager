import { useState } from "react";
import { Eye, EyeOff, Loader2, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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

import { useAddHuggingFaceAccountMutation } from "../api/huggingFaceAccountApi";

import {
    addAccountSchema,
    type AddAccountFormValues,
} from "../schemas/account.schema";

interface Props {
    open: boolean;
    onClose: () => void;
}

export default function AddAccountModal({
    open,
    onClose,
}: Props) {

    const [showApiKey, setShowApiKey] = useState(false);

    const [addAccount, { isLoading }] =
        useAddHuggingFaceAccountMutation();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<AddAccountFormValues>({
        resolver: zodResolver(addAccountSchema),
        defaultValues: {
            apiKey: "",
        },
    });

    const handleClose = () => {
        if (isLoading) return;

        reset();
        setShowApiKey(false);
        onClose();
    };

    const onSubmit = async (values: AddAccountFormValues) => {
        try {
            const account = await addAccount(values).unwrap();

            toast.success(
                `Account ${account.name} connected successfully`
            );

            reset();
            setShowApiKey(false);
            onClose();

        } catch {
            toast.error(
                "Unable to connect Hugging Face account. Check your API key."
            );
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!value) handleClose();
            }}
        >
            <DialogContent className="sm:max-w-[480px]">

                <DialogHeader>
                    <DialogTitle>
                        Add Hugging Face Account
                    </DialogTitle>

                    <DialogDescription>
                        Connect your Hugging Face account using
                        an access token.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-5"
                >
                    <div className="space-y-2">

                        <Label htmlFor="apiKey">
                            Access Token
                        </Label>

                        <div className="relative">
                            <Input
                                id="apiKey"
                                type={showApiKey ? "text" : "password"}
                                placeholder="hf_xxxxxxxxxxxxx"
                                autoComplete="off"
                                disabled={isLoading}
                                className="pr-10"
                                {...register("apiKey")}
                            />

                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="absolute right-0 top-0"
                                aria-label={
                                    showApiKey
                                        ? "Hide access token"
                                        : "Show access token"
                                }
                                onClick={() =>
                                    setShowApiKey((value) => !value)
                                }
                            >
                                {showApiKey ? (
                                    <EyeOff className="size-4" />
                                ) : (
                                    <Eye className="size-4" />
                                )}
                            </Button>
                        </div>

                        {errors.apiKey && (
                            <p className="text-sm text-destructive">
                                {errors.apiKey.message}
                            </p>
                        )}

                        <p className="text-xs text-muted-foreground">
                            Your account information will be fetched
                            automatically using this token.
                        </p>
                    </div>

                    <div className="rounded-lg border bg-muted/40 p-3">
                        <p className="text-sm font-medium">
                            Access Token Requirements
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                            Use a read token for viewing resources or
                            a write token for managing resources.
                        </p>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleClose}
                            disabled={isLoading}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Plus className="size-4" />
                            )}

                            {isLoading
                                ? "Connecting..."
                                : "Connect Account"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}