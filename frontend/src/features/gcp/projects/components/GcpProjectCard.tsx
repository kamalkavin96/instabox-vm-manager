import {
    FolderKanban,
    ArrowUpRight,
    Building2,
    FolderTree,
    Hash,
    Copy,
    Check,
    Clock3,
    Tag,
    Layers3,
    Circle,
} from "lucide-react";

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
} from "@/components/ui/card";

import type { GcpProject } from "../types/gcpProject.types";

interface Props {
    project: GcpProject;
    accountName?: string;
}

type CopyField = "projectId" | "projectNumber";

const getStatusConfig = (state?: string | null) => {

    switch (state) {

        case "ACTIVE":
            return {
                label: "Active",
                className:
                    "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                dotClassName: "fill-emerald-500 text-emerald-500",
            };

        case "DELETE_REQUESTED":
            return {
                label: "Deletion Requested",
                className:
                    "border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-400",
                dotClassName: "fill-red-500 text-red-500",
            };

        default:
            return {
                label: state || "Unknown",
                className:
                    "border-border bg-muted text-muted-foreground",
                dotClassName:
                    "fill-muted-foreground text-muted-foreground",
            };
    }
};

const getParentConfig = (parent?: string | null) => {

    if (!parent) {

        return {
            label: "Standalone",
            value: "No parent organization",
            icon: Layers3,
            className:
                "border-violet-500/20 bg-violet-500/10 text-violet-700 dark:text-violet-400",
        };
    }

    if (parent.startsWith("organizations/")) {

        return {
            label: "Organization",
            value: parent,
            icon: Building2,
            className:
                "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400",
        };
    }

    if (parent.startsWith("folders/")) {

        return {
            label: "Folder",
            value: parent,
            icon: FolderTree,
            className:
                "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        };
    }

    return {
        label: "Parent",
        value: parent,
        icon: Layers3,
        className: "border-border bg-muted text-muted-foreground",
    };
};

const formatDate = (value?: string | null) => {

    if (!value) return "Not synchronized";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Unknown";
    }

    return date.toLocaleString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

export default function GcpProjectCard({
    project,
    accountName,
}: Props) {

    const navigate = useNavigate();

    const [copiedField, setCopiedField] =
        useState<CopyField | null>(null);

    const status = getStatusConfig(project.state);

    const parent = getParentConfig(project.parent);

    const ParentIcon = parent.icon;

    const labels = Object.entries(project.labels ?? {});

    const visibleLabels = labels.slice(0, 4);

    const remainingLabels = Math.max(
        labels.length - visibleLabels.length,
        0
    );

    const displayName =
        project.displayName || project.projectId;

    // ==========================================
    // COPY TO CLIPBOARD
    // ==========================================

    const copyValue = async (
        field: CopyField,
        value: string
    ) => {

        if (!value) return;

        try {

            await navigator.clipboard.writeText(value);

            setCopiedField(field);

            toast.success(
                field === "projectId"
                    ? "Project ID copied"
                    : "Project number copied"
            );

        } catch {

            toast.error("Unable to copy value");
        }
    };

    // ==========================================
    // NAVIGATION
    // ==========================================

    const openProject = () => {

        navigate(
            `/gcp/projects/${project.accountId}/${project.projectNumber}`
        );
    };

    // ==========================================
    // RENDER
    // ==========================================

    return (

        <Card
            className="
                group
                flex
                h-full
                min-w-0
                flex-col
                gap-0
                overflow-hidden
                rounded-xl
                border
                border-border
                bg-card
                py-0
                shadow-sm
                transition-all
                duration-200
                hover:border-primary/30
                hover:shadow-md
            "
        >

            {/* ==================================
                HEADER
            ================================== */}

            <CardHeader className="min-w-0 space-y-3 p-4">

                <div className="flex min-w-0 items-start gap-3">

                    {/* PROJECT ICON */}

                    <div
                        className="
                            flex
                            size-10
                            shrink-0
                            items-center
                            justify-center
                            rounded-lg
                            border
                            border-blue-500/15
                            bg-blue-500/10
                            text-blue-600
                            dark:text-blue-400
                        "
                    >

                        <FolderKanban className="size-5" />

                    </div>

                    {/* PROJECT NAME */}

                    <div className="min-w-0 flex-1">

                        <button
                            type="button"
                            title={displayName}
                            onClick={openProject}
                            className="
                                block
                                w-full
                                truncate
                                text-left
                                text-sm
                                font-semibold
                                leading-6
                                text-foreground
                                transition-colors
                                hover:text-primary
                                focus-visible:outline-none
                                focus-visible:ring-2
                                focus-visible:ring-ring
                            "
                        >

                            {displayName}

                        </button>

                        <p
                            title={
                                accountName ||
                                `Account ${project.accountId}`
                            }
                            className="
                                truncate
                                text-xs
                                leading-5
                                text-muted-foreground
                            "
                        >

                            {accountName ||
                                `Account ${project.accountId}`}

                        </p>

                    </div>

                </div>

                {/* STATUS BADGES */}

                <div className="flex flex-wrap items-center gap-1.5">

                    <Badge
                        variant="outline"
                        className={`
                            gap-1.5
                            rounded-md
                            px-2
                            py-0.5
                            text-[11px]
                            font-medium
                            ${status.className}
                        `}
                    >

                        <Circle
                            className={`
                                size-1.5
                                ${status.dotClassName}
                            `}
                        />

                        {status.label}

                    </Badge>

                    <Badge
                        variant="outline"
                        className={`
                            gap-1
                            rounded-md
                            px-2
                            py-0.5
                            text-[11px]
                            font-medium
                            ${parent.className}
                        `}
                    >

                        <ParentIcon className="size-3" />

                        {parent.label}

                    </Badge>

                </div>

            </CardHeader>

            {/* ==================================
                PROJECT INFORMATION
            ================================== */}

            <CardContent className="min-w-0 flex-1 space-y-4 px-4 pb-4">

                <div
                    className="
                        min-w-0
                        divide-y
                        divide-border/70
                        rounded-lg
                        border
                        border-border/70
                        bg-muted/20
                    "
                >

                    {/* PROJECT ID */}

                    <div className="min-w-0 space-y-1 px-3 py-2.5">

                        <p className="text-[11px] font-medium text-muted-foreground">

                            Project ID

                        </p>

                        <div className="flex min-w-0 items-center gap-2">

                            <span
                                title={project.projectId}
                                className="
                                    min-w-0
                                    flex-1
                                    truncate
                                    font-mono
                                    text-xs
                                    font-medium
                                    text-foreground
                                "
                            >

                                {project.projectId || "—"}

                            </span>

                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                title="Copy project ID"
                                aria-label="Copy project ID"
                                disabled={!project.projectId}
                                className="
                                    size-6
                                    shrink-0
                                    text-muted-foreground
                                    hover:text-foreground
                                "
                                onClick={() =>
                                    copyValue(
                                        "projectId",
                                        project.projectId
                                    )
                                }
                                onBlur={() => setCopiedField(null)}
                            >

                                {copiedField === "projectId" ? (

                                    <Check className="size-3.5 text-emerald-500" />

                                ) : (

                                    <Copy className="size-3.5" />

                                )}

                            </Button>

                        </div>

                    </div>

                    {/* PROJECT NUMBER */}

                    <div className="flex min-w-0 items-center gap-2 px-3 py-2.5">

                        <Hash className="size-3.5 shrink-0 text-muted-foreground" />

                        <span className="shrink-0 text-xs text-muted-foreground">

                            Number

                        </span>

                        <span
                            title={String(project.projectNumber ?? "")}
                            className="
                                min-w-0
                                flex-1
                                truncate
                                text-right
                                font-mono
                                text-xs
                                font-medium
                            "
                        >

                            {project.projectNumber ?? "—"}

                        </span>

                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Copy project number"
                            aria-label="Copy project number"
                            disabled={!project.projectNumber}
                            className="size-6 shrink-0 text-muted-foreground"
                            onClick={() =>
                                copyValue(
                                    "projectNumber",
                                    String(project.projectNumber)
                                )
                            }
                            onBlur={() => setCopiedField(null)}
                        >

                            {copiedField === "projectNumber" ? (

                                <Check className="size-3.5 text-emerald-500" />

                            ) : (

                                <Copy className="size-3.5" />

                            )}

                        </Button>

                    </div>

                    {/* PARENT RESOURCE */}

                    <div className="flex min-w-0 items-center gap-2 px-3 py-3">

                        <ParentIcon className="size-3.5 shrink-0 text-muted-foreground" />

                        <span className="shrink-0 text-xs text-muted-foreground">

                            Parent

                        </span>

                        <span
                            title={parent.value}
                            className="
                                min-w-0
                                flex-1
                                truncate
                                text-right
                                text-xs
                                font-medium
                            "
                        >

                            {project.parent || "Standalone"}

                        </span>

                    </div>

                </div>

                {/* ==================================
                    LABELS
                ================================== */}

                <div className="min-w-0 space-y-2">

                    <div className="flex items-center justify-between gap-2">

                        <div className="flex items-center gap-1.5">

                            <Tag className="size-3.5 text-muted-foreground" />

                            <span className="text-xs font-medium text-muted-foreground">

                                Labels

                            </span>

                        </div>

                        <span className="text-[11px] text-muted-foreground">

                            {labels.length}

                        </span>

                    </div>

                    <div className="flex min-h-6 min-w-0 flex-wrap items-center gap-1.5">

                        {labels.length === 0 ? (

                            <span className="text-xs text-muted-foreground/80">

                                No labels assigned

                            </span>

                        ) : (

                            <>

                                {visibleLabels.map(([key, value]) => (

                                    <Badge
                                        key={key}
                                        variant="secondary"
                                        title={`${key}: ${value}`}
                                        className="
                                            min-w-0
                                            max-w-full
                                            gap-1
                                            rounded-md
                                            border
                                            border-border/50
                                            bg-muted
                                            px-2
                                            py-0.5
                                            text-[10px]
                                            font-normal
                                        "
                                    >

                                        <span className="truncate text-muted-foreground">

                                            {key}:

                                        </span>

                                        <span className="truncate font-medium text-foreground">

                                            {String(value)}

                                        </span>

                                    </Badge>

                                ))}

                                {remainingLabels > 0 && (

                                    <Badge
                                        variant="outline"
                                        title={labels
                                            .slice(4)
                                            .map(
                                                ([key, value]) =>
                                                    `${key}: ${value}`
                                            )
                                            .join("\n")}
                                        className="
                                            rounded-md
                                            px-2
                                            py-0.5
                                            text-[10px]
                                            text-muted-foreground
                                        "
                                    >

                                        +{remainingLabels} more

                                    </Badge>

                                )}

                            </>

                        )}

                    </div>

                </div>

            </CardContent>

            {/* ==================================
                FOOTER
            ================================== */}

            <CardFooter
                className="
                    mt-auto
                    flex
                    min-w-0
                    flex-wrap
                    items-center
                    justify-between
                    gap-3
                    border-t
                    border-border
                    bg-muted/25
                    px-4
                    py-3
                "
            >

                {/* SYNCHRONIZATION INFORMATION */}

                <div className="flex min-w-0 flex-1 items-center gap-2">

                    <Clock3 className="size-3.5 shrink-0 text-muted-foreground" />

                    <div className="min-w-0">

                        <p className="text-[10px] text-muted-foreground">

                            Last synchronized

                        </p>

                        <p
                            title={formatDate(project.syncedAt)}
                            className="
                                truncate
                                text-[11px]
                                font-medium
                                text-muted-foreground
                            "
                        >

                            {formatDate(project.syncedAt)}

                        </p>

                    </div>

                </div>

                {/* MANAGE BUTTON */}

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={openProject}
                    className="
                        h-8
                        shrink-0
                        gap-1.5
                        rounded-md
                        bg-background
                        px-3
                        text-xs
                        font-medium
                        transition-colors
                        hover:border-primary/30
                        hover:bg-primary/5
                        hover:text-primary
                    "
                >

                    Manage

                    <ArrowUpRight className="size-3.5" />

                </Button>

            </CardFooter>

        </Card>
    );
}