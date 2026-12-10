import {
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    Users,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    useCreateAivenAccountMutation,
    useUpdateAivenAccountMutation,
} from "../services/aivenAccountApi";

import type {
    AivenAccount,
    AivenAccountRequest,
} from "../types/aivenAccount.types";


interface AccountDialogProps {

    open: boolean;

    credentialId: number;

    account?: AivenAccount;

    onClose: () => void;

}


export function AccountDialog(
    props: AccountDialogProps,
) {

    if (!props.open) return null;

    return (
        <AccountDialogContent
            key={
                `${props.credentialId}:${props.account?.accountId ?? "create"}`
            }
            {...props}
        />
    );

}


function AccountDialogContent({
    open,
    credentialId,
    account,
    onClose,
}: AccountDialogProps) {

    const formId = useId();

    const submitting = useRef(false);

    const isEdit = account !== undefined;

    const [accountName, setAccountName] =
        useState(account?.accountName ?? "");

    const [parentAccountId, setParentAccountId] =
        useState(account?.parentAccountId ?? "");

    const [
        primaryBillingGroupId,
        setPrimaryBillingGroupId,
    ] = useState(
        account?.primaryBillingGroupId ?? "",
    );

    const [
        createAccount,
        { isLoading: isCreating },
    ] = useCreateAivenAccountMutation();

    const [
        updateAccount,
        { isLoading: isUpdating },
    ] = useUpdateAivenAccountMutation();

    const busy = isCreating || isUpdating;


    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();

        if (submitting.current) return;

        const name = accountName.trim();

        const parent = parentAccountId.trim();

        const billingGroup =
            primaryBillingGroupId.trim();

        if (!name || name.length > 83) {

            toast.error(
                "Account name must contain 1–83 characters.",
            );

            return;

        }

        if (parent.length > 36) {

            toast.error("Invalid parent account ID.");

            return;

        }

        if (
            billingGroup &&
            billingGroup.length !== 36
        ) {

            toast.error(
                "Billing group ID must contain 36 characters.",
            );

            return;

        }


        const request: AivenAccountRequest = {

            accountName: name,

            ...(!isEdit && parent
                ? { parentAccountId: parent }
                : {}),

            ...(billingGroup
                ? {
                    primaryBillingGroupId:
                        billingGroup,
                }
                : {}),

        };


        submitting.current = true;

        try {

            if (account) {

                await updateAccount({

                    credentialId,

                    accountId: account.accountId,

                    request,

                }).unwrap();

            } else {

                await createAccount({

                    credentialId,

                    request,

                }).unwrap();

            }

            toast.success(
                isEdit
                    ? "Account updated successfully"
                    : "Account created successfully",
            );

            onClose();

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            submitting.current = false;

        }

    }


    return (
        <AppModal
            open={open}
            onClose={onClose}
            title={
                isEdit
                    ? "Edit Account"
                    : "Create Account"
            }
            description="Manage your Aiven account."
            icon={<Users className="size-5" />}
            busy={busy}
            width={520}
            height={440}
            footer={
                <div className="flex justify-end gap-2">

                    <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        form={formId}
                        disabled={busy}
                    >
                        {busy && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        {isEdit
                            ? "Save Changes"
                            : "Create Account"}
                    </Button>

                </div>
            }
        >

            <form
                id={formId}
                onSubmit={handleSubmit}
            >

                <fieldset
                    disabled={busy}
                    className="space-y-5"
                >

                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-name`}>
                            Account Name *
                        </Label>

                        <Input
                            id={`${formId}-name`}
                            value={accountName}
                            maxLength={83}
                            required
                            onChange={(event) =>
                                setAccountName(
                                    event.target.value,
                                )
                            }
                        />

                    </div>


                    {!isEdit && (

                        <div className="space-y-2">

                            <Label htmlFor={`${formId}-parent`}>
                                Parent Account ID
                            </Label>

                            <Input
                                id={`${formId}-parent`}
                                value={parentAccountId}
                                maxLength={36}
                                onChange={(event) =>
                                    setParentAccountId(
                                        event.target.value,
                                    )
                                }
                            />

                        </div>

                    )}


                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-billing`}>
                            Primary Billing Group ID
                        </Label>

                        <Input
                            id={`${formId}-billing`}
                            value={primaryBillingGroupId}
                            maxLength={36}
                            onChange={(event) =>
                                setPrimaryBillingGroupId(
                                    event.target.value,
                                )
                            }
                        />

                        <p className="text-xs text-muted-foreground">
                            Optional. Leave unchanged to retain
                            the existing billing group.
                        </p>

                    </div>

                </fieldset>

            </form>

        </AppModal>
    );

}