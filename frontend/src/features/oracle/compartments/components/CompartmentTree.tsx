import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    ChevronDown,
    ChevronRight,
    Folder,
    FolderOpen,
    Building2,
    Plus,
    ArrowUpRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type {
    OracleCompartment,
    OracleCompartmentTree,
} from "../types/compartment.types";

import {
    getCompartmentRoute,
} from "../utils/compartment.utils";

import CompartmentStatusBadge from "./CompartmentStatusBadge";

interface TreeProps {
    nodes: OracleCompartmentTree[];
    onCreateChild: (compartment: OracleCompartment) => void;
}

export default function CompartmentTree({
    nodes,
    onCreateChild,
}: TreeProps) {

    return (
        <div className="space-y-1 rounded-xl border p-3">

            {nodes.map((node) => (

                <TreeNode
                    key={node.compartment.compartmentId}
                    node={node}
                    depth={0}
                    onCreateChild={onCreateChild}
                />

            ))}

            {nodes.length === 0 && (
                <p className="p-8 text-center text-sm text-muted-foreground">
                    No compartments found. Synchronize the tenancy first.
                </p>
            )}

        </div>
    );
}

interface TreeNodeProps {
    node: OracleCompartmentTree;
    depth: number;
    onCreateChild: (compartment: OracleCompartment) => void;
}

function TreeNode({
    node,
    depth,
    onCreateChild,
}: TreeNodeProps) {

    const navigate = useNavigate();

    const [expanded, setExpanded] = useState(depth < 2);

    const compartment = node.compartment;

    const hasChildren = node.children.length > 0;

    const Icon = compartment.rootCompartment
        ? Building2
        : expanded && hasChildren
            ? FolderOpen
            : Folder;

    return (
        <div>

            <div
                className="group flex items-center gap-2 rounded-md py-2 pr-2 hover:bg-muted/50"
                style={{
                    paddingLeft: Math.min(depth, 12) * 20 + 8,
                }}
            >

                <Button
                    variant="ghost"
                    size="icon"
                    className="size-6 shrink-0"
                    disabled={!hasChildren}
                    aria-label={expanded ? "Collapse" : "Expand"}
                    aria-expanded={hasChildren ? expanded : undefined}
                    onClick={() =>
                        setExpanded((previous) => !previous)
                    }
                >
                    {hasChildren && (
                        expanded
                            ? <ChevronDown className="size-4" />
                            : <ChevronRight className="size-4" />
                    )}
                </Button>

                <Icon className="size-5 shrink-0 text-amber-500" />

                <button
                    type="button"
                    className="min-w-0 flex-1 truncate text-left text-sm font-medium"
                    onClick={() =>
                        navigate(
                            getCompartmentRoute(
                                compartment.tenancyId,
                                compartment.compartmentId,
                            ),
                        )
                    }
                >
                    {compartment.name}
                </button>

                {compartment.rootCompartment && (
                    <span className="text-xs text-muted-foreground">
                        Root
                    </span>
                )}

                {hasChildren && (
                    <span className="text-xs text-muted-foreground">
                        {node.children.length} children
                    </span>
                )}

                <CompartmentStatusBadge
                    status={compartment.lifecycleState}
                />

                <Button
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    disabled={compartment.lifecycleState !== "ACTIVE"}
                    aria-label="Create child compartment"
                    onClick={() => onCreateChild(compartment)}
                >
                    <Plus className="size-4" />
                </Button>

                <Button
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    aria-label="Open compartment"
                    onClick={() =>
                        navigate(
                            getCompartmentRoute(
                                compartment.tenancyId,
                                compartment.compartmentId,
                            ),
                        )
                    }
                >
                    <ArrowUpRight className="size-4" />
                </Button>

            </div>

            {expanded && hasChildren && (

                <div>

                    {node.children.map((child) => (

                        <TreeNode
                            key={child.compartment.compartmentId}
                            node={child}
                            depth={depth + 1}
                            onCreateChild={onCreateChild}
                        />

                    ))}

                </div>

            )}

        </div>
    );
}