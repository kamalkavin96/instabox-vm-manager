import { useNavigate } from "react-router-dom";

import {
    Folder,
    Building2,
    ArrowUpRight,
    Copy,
} from "lucide-react";

import {
    Card,
    CardHeader,
    CardContent,
    CardFooter,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import type {
    OracleCompartment,
} from "../types/compartment.types";

import {
    formatDate,
    shortenOcid,
    copyToClipboard,
    getCompartmentRoute,
} from "../utils/compartment.utils";

import CompartmentStatusBadge from "./CompartmentStatusBadge";

interface Props {
    compartment: OracleCompartment;
    childCount: number;
    tenancyName?: string;
    path?: string;
}

export default function CompartmentCard({
    compartment,
    childCount,
    tenancyName,
    path,
}: Props) {

    const navigate = useNavigate();

    const Icon = compartment.rootCompartment
        ? Building2
        : Folder;

    return (
        <Card className="flex flex-col transition-shadow hover:shadow-md">

            <CardHeader>

                <div className="flex items-start gap-3">

                    <div className="rounded-xl bg-amber-500/10 p-3">

                        <Icon className="size-6 text-amber-600" />

                    </div>

                    <div className="min-w-0 flex-1">

                        <h3 className="truncate font-semibold">
                            {compartment.name}
                        </h3>

                        <p className="truncate text-xs text-muted-foreground">
                            {tenancyName ?? "Oracle Cloud"}
                        </p>

                        <div className="mt-2 flex flex-wrap gap-1">

                            <CompartmentStatusBadge
                                status={compartment.lifecycleState}
                            />

                            {compartment.rootCompartment && (
                                <Badge variant="secondary">
                                    Root
                                </Badge>
                            )}

                        </div>

                    </div>

                </div>

            </CardHeader>

            <CardContent className="flex-1 space-y-4">

                <p className="line-clamp-2 text-sm text-muted-foreground">
                    {compartment.description || "No description"}
                </p>

                {path && (
                    <p className="break-all text-xs text-muted-foreground">
                        {path}
                    </p>
                )}

                <div className="flex items-center gap-2 rounded-md bg-muted/50 p-2">

                    <code className="min-w-0 flex-1 truncate text-xs">
                        {shortenOcid(compartment.compartmentId)}
                    </code>

                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        aria-label="Copy compartment OCID"
                        onClick={() =>
                            void copyToClipboard(
                                compartment.compartmentId,
                                "Compartment OCID",
                            )
                        }
                    >
                        <Copy className="size-3" />
                    </Button>

                </div>

                <div className="flex justify-between text-sm">

                    <span className="text-muted-foreground">
                        Child Compartments
                    </span>

                    <span className="font-semibold">
                        {childCount}
                    </span>

                </div>

            </CardContent>

            <CardFooter className="justify-between gap-3 border-t pt-4">

                <div className="text-xs text-muted-foreground">
                    <p>Last synchronized</p>
                    <p>{formatDate(compartment.syncedAt)}</p>
                </div>

                <Button
                    size="sm"
                    onClick={() =>
                        navigate(
                            getCompartmentRoute(
                                compartment.tenancyId,
                                compartment.compartmentId,
                            ),
                        )
                    }
                >
                    Manage
                    <ArrowUpRight className="size-4" />
                </Button>

            </CardFooter>

        </Card>
    );
}