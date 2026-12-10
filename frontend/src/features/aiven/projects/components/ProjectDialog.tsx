import {
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    FolderKanban,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    useCreateAivenProjectMutation,
    useUpdateAivenProjectMutation,
} from "../services/aivenProjectApi";

import type {
    AivenProject,
    AivenProjectUpdateRequest,
} from "../types/aivenProject.types";


interface ProjectDialogProps {
    open: boolean;
    credentialId: number;
    organizationId: string;
    project?: AivenProject;
    onClose: () => void;
    onSaved?: (project: AivenProject) => void;
}


export function ProjectDialog(props: ProjectDialogProps) {

    if (!props.open) return null;

    return (
        <ProjectDialogContent
            key={`${props.credentialId}:${props.organizationId}:${props.project?.projectId ?? "create"}`}
            {...props}
        />
    );
}


function ProjectDialogContent({
    open,
    credentialId,
    organizationId,
    project,
    onClose,
    onSaved,
}: ProjectDialogProps) {

    const formId = useId();

    const submitting = useRef(false);

    const isEdit = project !== undefined;

    const [name, setName] = useState(
        project?.projectId ?? "",
    );

    const [billingGroupId, setBillingGroupId] =
        useState(project?.billingGroupId ?? "");

    const [parentId, setParentId] =
        useState(project?.parentId ?? "");

    const [basePort, setBasePort] = useState(
        project?.basePort?.toString() ?? "",
    );

    const [tags, setTags] = useState(
        JSON.stringify(
            project?.tags ?? {},
            null,
            2,
        ),
    );

    const [emails, setEmails] = useState(
        project?.techEmails
            ?.map((item) => item.email)
            .join("\n") ?? "",
    );


    const [
        createProject,
        { isLoading: isCreating },
    ] = useCreateAivenProjectMutation();

    const [
        updateProject,
        { isLoading: isUpdating },
    ] = useUpdateAivenProjectMutation();

    const busy = isCreating || isUpdating;


    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();

        if (submitting.current) return;

        const projectName = name.trim();

        const billingGroup = billingGroupId.trim();

        const parent = parentId.trim();

        if (!projectName || projectName.length > 63) {
            toast.error(
                "Project name must contain 1–63 characters.",
            );
            return;
        }

        if (!isEdit && !billingGroup) {
            toast.error("Billing group ID is required.");
            return;
        }

        const port = basePort.trim()
            ? Number(basePort)
            : undefined;

        if (
            port !== undefined &&
            (
                !Number.isInteger(port) ||
                port < 10000 ||
                port > 30000
            )
        ) {
            toast.error(
                "Base port must be between 10000 and 30000.",
            );
            return;
        }


        let parsedTags: Record<string, string>;

        try {

            const parsed: unknown =
                JSON.parse(tags.trim() || "{}");

            if (
                parsed === null ||
                typeof parsed !== "object" ||
                Array.isArray(parsed) ||
                !Object.values(parsed).every(
                    (value) => typeof value === "string",
                )
            ) {
                throw new Error("Invalid tags");
            }

            parsedTags = parsed as Record<string, string>;

        } catch {
            toast.error(
                "Tags must be a JSON object containing string values.",
            );
            return;
        }


        const technicalEmails = emails
            .split(/[\n,]/)
            .map((email) => email.trim())
            .filter(Boolean)
            .map((email) => ({ email }));

        if (technicalEmails.length > 10) {
            toast.error(
                "A maximum of 10 technical emails is allowed.",
            );
            return;
        }

        if (
            technicalEmails.some(
                ({ email }) =>
                    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
            )
        ) {
            toast.error("Invalid technical email address.");
            return;
        }


        submitting.current = true;

        try {

            let result: AivenProject;

            if (project) {

                const request: AivenProjectUpdateRequest = {};

                if (projectName !== project.projectId) {
                    request.projectName = projectName;
                }

                if (
                    billingGroup &&
                    billingGroup !== project.billingGroupId
                ) {
                    request.billingGroupId = billingGroup;
                }

                if (
                    parent &&
                    parent !== project.parentId
                ) {
                    request.parentId = parent;
                }

                if (
                    port !== undefined &&
                    port !== project.basePort
                ) {
                    request.basePort = port;
                }

                if (
                    JSON.stringify(parsedTags) !==
                    JSON.stringify(project.tags ?? {})
                ) {
                    request.tags = parsedTags;
                }

                if (
                    JSON.stringify(technicalEmails) !==
                    JSON.stringify(project.techEmails ?? [])
                ) {
                    request.techEmails = technicalEmails;
                }

                if (Object.keys(request).length === 0) {
                    toast.info("No changes to save.");
                    return;
                }

                result = await updateProject({
                    credentialId,
                    organizationId,
                    projectId: project.projectId,
                    request,
                }).unwrap();

            } else {

                result = await createProject({
                    credentialId,
                    organizationId,

                    request: {
                        projectId: projectName,
                        billingGroupId: billingGroup,
                        parentId: parent || undefined,
                        basePort: port,
                        tags: parsedTags,
                        techEmails: technicalEmails,
                    },

                }).unwrap();

            }

            toast.success(
                isEdit
                    ? "Project updated"
                    : "Project created",
            );

            onSaved?.(result);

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
                    ? "Edit Project"
                    : "Create Project"
            }
            description="Configure your Aiven project."
            icon={<FolderKanban className="size-5" />}
            busy={busy}
            width={680}
            height={720}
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
                            : "Create Project"}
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

                        <Label>Organization ID</Label>

                        <Input
                            value={organizationId}
                            readOnly
                        />

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-name`}>
                            Project Name *
                        </Label>

                        <Input
                            id={`${formId}-name`}
                            value={name}
                            maxLength={63}
                            required
                            onChange={(event) =>
                                setName(event.target.value)
                            }
                        />

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-billing`}>
                            Billing Group ID {!isEdit && "*"}
                        </Label>

                        <Input
                            id={`${formId}-billing`}
                            value={billingGroupId}
                            required={!isEdit}
                            onChange={(event) =>
                                setBillingGroupId(
                                    event.target.value,
                                )
                            }
                        />

                    </div>


                    <div className="grid gap-4 sm:grid-cols-2">

                        <div className="space-y-2">

                            <Label htmlFor={`${formId}-parent`}>
                                Parent ID
                            </Label>

                            <Input
                                id={`${formId}-parent`}
                                value={parentId}
                                onChange={(event) =>
                                    setParentId(event.target.value)
                                }
                            />

                        </div>


                        <div className="space-y-2">

                            <Label htmlFor={`${formId}-port`}>
                                Base Port
                            </Label>

                            <Input
                                id={`${formId}-port`}
                                type="number"
                                min={10000}
                                max={30000}
                                step={1}
                                value={basePort}
                                onChange={(event) =>
                                    setBasePort(event.target.value)
                                }
                            />

                        </div>

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-tags`}>
                            Project Tags (JSON)
                        </Label>

                        <Textarea
                            id={`${formId}-tags`}
                            value={tags}
                            rows={5}
                            className="font-mono text-xs"
                            onChange={(event) =>
                                setTags(event.target.value)
                            }
                        />

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-emails`}>
                            Technical Emails
                        </Label>

                        <Textarea
                            id={`${formId}-emails`}
                            value={emails}
                            rows={4}
                            placeholder="admin@example.com"
                            onChange={(event) =>
                                setEmails(event.target.value)
                            }
                        />

                        <p className="text-xs text-muted-foreground">
                            One email per line. Maximum 10 emails.
                        </p>

                    </div>

                </fieldset>

            </form>

        </AppModal>
    );
}