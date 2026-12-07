import {
    UserRound,
    ShieldCheck,
    ShieldAlert,
    Copy,
    RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    useGetOracleTenancyUserQuery,
} from "../api/oracleTenancyApi";

import {
    copyToClipboard,
    formatDate,
    getErrorMessage,
} from "../utils/tenancy.utils";

export default function TenancyUserDetails({
    tenancyId,
}: {
    tenancyId: string;
}) {

    const {
        currentData: user,
        isLoading,
        isFetching,
        error,
        refetch,
    } = useGetOracleTenancyUserQuery(tenancyId, {
        skip: !tenancyId,
    });

    if (isLoading) {
        return <Skeleton className="h-64 w-full" />;
    }

    if (error || !user) {

        return (
            <div className="space-y-3 rounded-lg border p-5">

                <p className="text-sm text-destructive">
                    {getErrorMessage(
                        error,
                        "Unable to retrieve IAM user",
                    )}
                </p>

                <Button
                    variant="outline"
                    onClick={() => void refetch()}
                >
                    Retry
                </Button>

            </div>
        );
    }

    const fields = [
        { label: "User Name", value: user.name },
        { label: "Email", value: user.email },
        { label: "Description", value: user.description },
        { label: "Created At", value: formatDate(user.timeCreated) },
    ];

    return (
        <Card>

            <CardHeader>

                <div className="flex items-center justify-between">

                    <CardTitle className="flex items-center gap-2">
                        <UserRound className="size-5" />
                        IAM User
                    </CardTitle>

                    <Button
                        size="sm"
                        variant="outline"
                        disabled={isFetching}
                        onClick={() => void refetch()}
                    >
                        <RefreshCw
                            className={`size-4 ${
                                isFetching ? "animate-spin" : ""
                            }`}
                        />

                        Refresh
                    </Button>

                </div>

            </CardHeader>

            <CardContent className="space-y-5">

                <div className="flex flex-wrap gap-2">

                    <Badge variant="outline">
                        {user.lifecycleState ?? "Unknown"}
                    </Badge>

                    <Badge variant="secondary">
                        Email: {
                            user.emailVerified === true
                                ? "Verified"
                                : user.emailVerified === false
                                    ? "Unverified"
                                    : "Unknown"
                        }
                    </Badge>

                    <Badge
                        variant="outline"
                        className="gap-1"
                    >
                        {user.isMfaActivated
                            ? <ShieldCheck className="size-3" />
                            : <ShieldAlert className="size-3" />}

                        MFA: {
                            user.isMfaActivated === true
                                ? "Enabled"
                                : user.isMfaActivated === false
                                    ? "Disabled"
                                    : "Unknown"
                        }
                    </Badge>

                </div>

                <div className="space-y-2">

                    <p className="text-sm text-muted-foreground">
                        User OCID
                    </p>

                    <div className="flex items-center gap-2 rounded-md bg-muted p-3">

                        <code className="min-w-0 flex-1 break-all text-xs">
                            {user.id}
                        </code>

                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Copy user OCID"
                            onClick={() =>
                                void copyToClipboard(user.id, "User OCID")
                            }
                        >
                            <Copy className="size-4" />
                        </Button>

                    </div>

                </div>

                <div className="grid gap-5 md:grid-cols-2">

                    {fields.map((field) => (

                        <div key={field.label}>

                            <p className="text-sm text-muted-foreground">
                                {field.label}
                            </p>

                            <p className="mt-1 break-all text-sm font-medium">
                                {field.value || "—"}
                            </p>

                        </div>

                    ))}

                </div>

            </CardContent>

        </Card>
    );
}