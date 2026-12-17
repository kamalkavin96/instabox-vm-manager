import { useEffect, useRef, useState } from "react";

import { Loader2, Save } from "lucide-react";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
    Alert,
    AlertDescription,
} from "@/components/ui/alert";

import type {
    AtlasAccountResponse,
    AtlasUpdateAccountRequest,
} from "../types/atlasAccount.types";

interface EditAtlasAccountDialogProps {
    open: boolean;
    account: AtlasAccountResponse;
    isSaving?: boolean;
    error?: string | null;
    onOpenChange: (open: boolean) => void;
    onSave: (
        request: AtlasUpdateAccountRequest,
    ) => Promise<boolean>;
}

export default function EditAtlasAccountDialog({
    open,
    account,
    isSaving = false,
    error,
    onOpenChange,
    onSave,
}: EditAtlasAccountDialogProps) {

    const [accountName, setAccountName] = useState("");
    const [description, setDescription] = useState("");

    const submittingRef = useRef(false);

    useEffect(() => {

        if (open) {
            setAccountName(account.accountName);
            setDescription(account.description ?? "");
        }

    }, [
        open,
        account.id,
        account.accountName,
        account.description,
    ]);

    const handleSubmit = async (
        event: React.FormEvent<HTMLFormElement>,
    ) => {

        event.preventDefault();

        if (
            !accountName.trim()
            || isSaving
            || submittingRef.current
        ) {
            return;
        }

        submittingRef.current = true;

        try {

            const success = await onSave({
                accountName: accountName.trim(),
                description: description.trim(),
            });

            if (success) {
                onOpenChange(false);
            }

        } finally {
            submittingRef.current = false;
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={nextOpen => {
                if (!isSaving && !submittingRef.current) {
                    onOpenChange(nextOpen);
                }
            }}
        >

            <DialogContent className="sm:max-w-lg">

                <DialogHeader>

                    <DialogTitle>
                        Edit Atlas Account
                    </DialogTitle>

                    <DialogDescription>
                        Update the local account name and description.
                        Authentication credentials will remain unchanged.
                    </DialogDescription>

                </DialogHeader>

                <form
                    className="space-y-5"
                    onSubmit={handleSubmit}
                >

                    <div className="space-y-2">

                        <Label htmlFor="atlas-edit-account-name">
                            Account Name
                        </Label>

                        <Input
                            id="atlas-edit-account-name"
                            value={accountName}
                            required
                            maxLength={150}
                            disabled={isSaving}
                            onChange={event =>
                                setAccountName(event.target.value)
                            }
                        />

                    </div>

                    <div className="space-y-2">

                        <Label htmlFor="atlas-edit-description">
                            Description
                        </Label>

                        <Textarea
                            id="atlas-edit-description"
                            value={description}
                            rows={4}
                            maxLength={1000}
                            disabled={isSaving}
                            onChange={event =>
                                setDescription(event.target.value)
                            }
                        />

                    </div>

                    {error && (
                        <Alert variant="destructive">
                            <AlertDescription>
                                {error}
                            </AlertDescription>
                        </Alert>
                    )}

                    <DialogFooter>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={isSaving}
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={
                                isSaving || !accountName.trim()
                            }
                        >
                            {isSaving ? (
                                <Loader2 className="mr-2 size-4 animate-spin" />
                            ) : (
                                <Save className="mr-2 size-4" />
                            )}

                            {isSaving ? "Saving..." : "Save Changes"}

                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>

        </Dialog>
    );
}
