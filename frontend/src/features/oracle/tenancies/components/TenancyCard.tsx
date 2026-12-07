import { useState } from "react";

import { useNavigate } from "react-router-dom";

import {
    ArrowUpRight,
    Cloud,
    Copy,
    Globe2,
    KeyRound,
    MoreVertical,
    Pencil,
    ShieldCheck,
    Trash2,
} from "lucide-react";

import { toast } from "sonner";

import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type {
    OracleTenancy,
} from "../types/tenancy.types";

import {
    useVerifyOracleTenancyMutation,
} from "../api/oracleTenancyApi";

import {
    copyToClipboard,
    formatDate,
    getRegionLabel,
    getTenancyRoute,
    getErrorMessage,
    shortenOcid,
} from "../utils/tenancy.utils";

import TenancyStatusBadge from "./TenancyStatusBadge";
import TenancyFormModal from "./TenancyFormModal";
import DeleteTenancyModal from "./DeleteTenancyModal";
import SyncTenancyButton from "./SyncTenancyButton";

interface TenancyCardProps {
    tenancy: OracleTenancy;
}

export default function TenancyCard({
    tenancy,
}: TenancyCardProps) {

    const navigate = useNavigate();

    const [editOpen, setEditOpen] = useState(false);

    const [deleteOpen, setDeleteOpen] = useState(false);

    const [verify, { isLoading: verifying }] =
        useVerifyOracleTenancyMutation();

    async function handleVerify() {

        try {

            const result = await verify(
                tenancy.tenancyId,
            ).unwrap();

            if (result.verified) {
                toast.success(result.message);
            } else {
                toast.error(result.message);
            }

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Verification failed"),
            );
        }
    }

    return (
        <>
            <Card className="flex flex-col transition-shadow hover:shadow-md">

                <CardHeader className="pb-3">

                    <div className="flex items-start gap-3">

                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-600">

                            <Cloud className="size-6" />

                        </div>

                        <div className="min-w-0 flex-1">

                            <h3 className="truncate font-semibold">
                                {tenancy.accountName}
                            </h3>

                            <p className="truncate text-sm text-muted-foreground">
                                {tenancy.tenancyName ?? "Oracle Cloud"}
                            </p>

                            <div className="mt-2">
                                <TenancyStatusBadge
                                    verified={tenancy.credentialsVerified}
                                />
                            </div>

                        </div>

                        <DropdownMenu>

                            <DropdownMenuTrigger asChild>

                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Tenancy actions"
                                >
                                    <MoreVertical className="size-4" />
                                </Button>

                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end">

                                <DropdownMenuItem
                                    onClick={() => setEditOpen(true)}
                                >
                                    <Pencil className="size-4" />
                                    Edit Credentials
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                    disabled={verifying}
                                    onClick={() => void handleVerify()}
                                >
                                    <ShieldCheck className="size-4" />
                                    Verify Credentials
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                    onClick={() =>
                                        void copyToClipboard(
                                            tenancy.tenancyId,
                                            "Tenancy OCID",
                                        )
                                    }
                                >
                                    <Copy className="size-4" />
                                    Copy Tenancy OCID
                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                    className="text-destructive"
                                    onClick={() => setDeleteOpen(true)}
                                >
                                    <Trash2 className="size-4" />
                                    Remove Tenancy
                                </DropdownMenuItem>

                            </DropdownMenuContent>

                        </DropdownMenu>

                    </div>

                </CardHeader>

                <CardContent className="flex-1 space-y-4">

                    <div className="rounded-md bg-muted/40 p-3">

                        <p className="mb-1 text-xs text-muted-foreground">
                            Tenancy OCID
                        </p>

                        <div className="flex items-center gap-2">

                            <code className="min-w-0 flex-1 truncate text-xs">
                                {shortenOcid(tenancy.tenancyId)}
                            </code>

                            <Button
                                size="icon"
                                variant="ghost"
                                className="size-7"
                                aria-label="Copy tenancy OCID"
                                onClick={() =>
                                    void copyToClipboard(
                                        tenancy.tenancyId,
                                        "Tenancy OCID",
                                    )
                                }
                            >
                                <Copy className="size-3" />
                            </Button>

                        </div>

                    </div>

                    <div className="space-y-3 text-sm">

                        <div className="flex items-center gap-2">

                            <Globe2 className="size-4 text-muted-foreground" />

                            <span className="text-muted-foreground">
                                Default Region
                            </span>

                            <span className="ml-auto text-right font-medium">
                                {getRegionLabel(tenancy.region)}
                            </span>

                        </div>

                        <div className="flex items-center gap-2">

                            <Globe2 className="size-4 text-muted-foreground" />

                            <span className="text-muted-foreground">
                                Home Region
                            </span>

                            <span className="ml-auto text-right font-medium">
                                {getRegionLabel(tenancy.homeRegionName)}
                            </span>

                        </div>

                        <div className="flex items-center gap-2">

                            <KeyRound className="size-4 text-muted-foreground" />

                            <span className="text-muted-foreground">
                                Authentication
                            </span>

                            <span className="ml-auto font-medium">
                                RSA API Key
                            </span>

                        </div>

                    </div>

                </CardContent>

                <CardFooter className="flex flex-wrap justify-between gap-3 border-t pt-4">

                    <div className="text-xs text-muted-foreground">

                        <p>Last synchronized</p>

                        <p>{formatDate(tenancy.syncedAt)}</p>

                    </div>

                    <div className="flex gap-2">

                        <SyncTenancyButton
                            tenancyId={tenancy.tenancyId}
                        />

                        <Button
                            size="sm"
                            onClick={() =>
                                navigate(
                                    getTenancyRoute(tenancy.tenancyId),
                                )
                            }
                        >
                            Manage
                            <ArrowUpRight className="size-4" />
                        </Button>

                    </div>

                </CardFooter>

            </Card>

            <TenancyFormModal
                open={editOpen}
                onOpenChange={setEditOpen}
                tenancy={tenancy}
            />

            <DeleteTenancyModal
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                tenancy={tenancy}
            />

        </>
    );
}