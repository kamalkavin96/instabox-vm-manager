import {
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    Building2,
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
    useCreateAivenOrganizationMutation,
    useUpdateAivenOrganizationMutation,
} from "../services/aivenOrganizationApi";

import type {
    AivenOrganization,
    AivenOrganizationRequest,
    AivenOrganizationTier,
} from "../types/aivenOrganization.types";


interface OrganizationDialogProps {

    open: boolean;

    credentialId: number;

    organization?: AivenOrganization;

    onClose: () => void;

}


export function OrganizationDialog(
    props: OrganizationDialogProps,
) {

    if (!props.open) return null;

    return (
        <OrganizationDialogContent
            key={`${props.credentialId}:${props.organization?.organizationId ?? "create"}`}
            {...props}
        />
    );

}


function OrganizationDialogContent({
    open,
    credentialId,
    organization,
    onClose,
}: OrganizationDialogProps) {

    const formId = useId();

    const submitting = useRef(false);

    const isEdit = organization !== undefined;

    const [name, setName] = useState(
        organization?.organizationName ?? "",
    );

    const [tier, setTier] = useState(
        organization?.tier ?? "",
    );

    const [billingGroupId, setBillingGroupId] =
        useState("");


    const [
        createOrganization,
        { isLoading: isCreating },
    ] = useCreateAivenOrganizationMutation();

    const [
        updateOrganization,
        { isLoading: isUpdating },
    ] = useUpdateAivenOrganizationMutation();

    const busy = isCreating || isUpdating;


    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();

        if (submitting.current) return;

        const organizationName = name.trim();

        const billingGroup = billingGroupId.trim();

        if (
            !organizationName ||
            organizationName.length > 83
        ) {

            toast.error(
                "Organization name must contain 1–83 characters.",
            );

            return;

        }

        if (
            tier &&
            tier !== "business" &&
            tier !== "personal"
        ) {

            toast.error("Invalid organization tier.");

            return;

        }

        if (
            !isEdit &&
            billingGroup &&
            billingGroup.length !== 36
        ) {

            toast.error(
                "Billing group ID must contain 36 characters.",
            );

            return;

        }


        const request: AivenOrganizationRequest = {

            organizationName,

            ...(tier
                ? {
                    tier: tier as AivenOrganizationTier,
                }
                : {}),

            ...(!isEdit && billingGroup
                ? {
                    primaryBillingGroupId: billingGroup,
                }
                : {}),

        };


        submitting.current = true;

        try {

            if (organization) {

                await updateOrganization({

                    credentialId,

                    organizationId:
                        organization.organizationId,

                    request,

                }).unwrap();

            } else {

                await createOrganization({

                    credentialId,

                    request,

                }).unwrap();

            }

            toast.success(
                isEdit
                    ? "Organization updated"
                    : "Organization created",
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
                    ? "Edit Organization"
                    : "Create Organization"
            }
            description="Manage your Aiven organization."
            icon={<Building2 className="size-5" />}
            busy={busy}
            width={520}
            height={420}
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
                            : "Create Organization"}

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
                            Organization Name *
                        </Label>

                        <Input
                            id={`${formId}-name`}
                            value={name}
                            maxLength={83}
                            required
                            onChange={(event) =>
                                setName(event.target.value)
                            }
                        />

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-tier`}>
                            Organization Tier
                        </Label>

                        <select
                            id={`${formId}-tier`}
                            value={tier}
                            className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                            onChange={(event) =>
                                setTier(event.target.value)
                            }
                        >

                            <option value="">
                                Not specified
                            </option>

                            <option value="personal">
                                Personal
                            </option>

                            <option value="business">
                                Business
                            </option>

                        </select>

                    </div>


                    {!isEdit && (

                        <div className="space-y-2">

                            <Label htmlFor={`${formId}-billing`}>
                                Primary Billing Group ID
                            </Label>

                            <Input
                                id={`${formId}-billing`}
                                value={billingGroupId}
                                maxLength={36}
                                onChange={(event) =>
                                    setBillingGroupId(
                                        event.target.value,
                                    )
                                }
                            />

                        </div>

                    )}

                </fieldset>

            </form>

        </AppModal>
    );

}