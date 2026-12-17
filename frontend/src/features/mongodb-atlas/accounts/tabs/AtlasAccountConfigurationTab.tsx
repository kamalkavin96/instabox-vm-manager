import {
    Pencil,
    KeyRound,
    ShieldCheck,
    Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
} from "@/components/ui/card";

import {
    Alert,
    AlertTitle,
    AlertDescription,
} from "@/components/ui/alert";

import AtlasBadge from "../../common/components/AtlasBadge";
import AtlasAuthTypeBadge from "../../common/components/AtlasAuthTypeBadge";
import AtlasAccountStatusBadge from "../../common/components/AtlasAccountStatusBadge";

import {
    formatAtlasDateTime,
} from "../../common/utils/atlasFormat.utils";

import type {
    AtlasAccountResponse,
    AtlasAccountValidationResponse,
} from "../types/atlasAccount.types";

interface AtlasAccountConfigurationTabProps {
    account: AtlasAccountResponse;
    validationResult?: AtlasAccountValidationResponse | null;
    isBusy?: boolean;
    isValidating?: boolean;
    onEdit: () => void;
    onUpdateCredentials: () => void;
    onValidate: () => void | Promise<void>;
}

export default function AtlasAccountConfigurationTab({
    account,
    validationResult,
    isBusy = false,
    isValidating = false,
    onEdit,
    onUpdateCredentials,
    onValidate,
}: AtlasAccountConfigurationTabProps) {

    const isApiKey = account.authType === "API_KEY";

    const secretConfigured = isApiKey
        ? account.privateKeyConfigured
        : account.clientSecretConfigured;

    const publicIdentifier = isApiKey
        ? account.publicKey
        : account.clientId;

    const maskedIdentifier = publicIdentifier
        ? publicIdentifier.length > 4
            ? `••••••••${publicIdentifier.slice(-4)}`
            : "••••"
        : "Not configured";

    return (
        <div className="space-y-6">

            <Card>

                <CardHeader className="flex flex-row items-start justify-between gap-4">

                    <div className="space-y-1">

                        <CardTitle>
                            General Configuration
                        </CardTitle>

                        <CardDescription>
                            Manage local account information.
                        </CardDescription>

                    </div>

                    <Button
                        variant="outline"
                        disabled={isBusy}
                        onClick={onEdit}
                    >
                        <Pencil className="mr-2 size-4" />
                        Edit
                    </Button>

                </CardHeader>

                <CardContent>

                    <dl className="grid gap-5 sm:grid-cols-2">

                        <div className="space-y-1">

                            <dt className="text-xs text-muted-foreground">
                                Account Name
                            </dt>

                            <dd className="font-medium">
                                {account.accountName}
                            </dd>

                        </div>

                        <div className="space-y-1">

                            <dt className="text-xs text-muted-foreground">
                                Description
                            </dt>

                            <dd className="break-words text-sm">
                                {account.description || "—"}
                            </dd>

                        </div>

                    </dl>

                </CardContent>

            </Card>

            <Card>

                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">

                    <div className="space-y-1">

                        <CardTitle>
                            Authentication Credentials
                        </CardTitle>

                        <CardDescription>
                            Atlas Administration API authentication.
                        </CardDescription>

                    </div>

                    <Button
                        variant="outline"
                        disabled={isBusy}
                        onClick={onUpdateCredentials}
                    >
                        <KeyRound className="mr-2 size-4" />
                        Update Credentials
                    </Button>

                </CardHeader>

                <CardContent className="space-y-5">

                    <dl className="grid gap-5 sm:grid-cols-2">

                        <div className="space-y-1">

                            <dt className="text-xs text-muted-foreground">
                                Authentication Type
                            </dt>

                            <dd>
                                <AtlasAuthTypeBadge
                                    authType={account.authType}
                                />
                            </dd>

                        </div>

                        <div className="space-y-1">

                            <dt className="text-xs text-muted-foreground">
                                {isApiKey ? "Public Key" : "Client ID"}
                            </dt>

                            <dd className="font-mono text-sm">
                                {maskedIdentifier}
                            </dd>

                        </div>

                        <div className="space-y-1">

                            <dt className="text-xs text-muted-foreground">
                                {isApiKey ? "Private Key" : "Client Secret"}
                            </dt>

                            <dd>

                                <AtlasBadge
                                    tone={secretConfigured ? "success" : "danger"}
                                >
                                    {secretConfigured
                                        ? "Configured"
                                        : "Not Configured"}
                                </AtlasBadge>

                            </dd>

                        </div>

                        <div className="space-y-1">

                            <dt className="text-xs text-muted-foreground">
                                Account Status
                            </dt>

                            <dd>
                                <AtlasAccountStatusBadge
                                    status={account.status}
                                    enabled={account.enabled}
                                />
                            </dd>

                        </div>

                    </dl>

                    <p className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
                        Private keys and client secrets are not displayed.
                        These credentials are separate from MongoDB database
                        connection credentials.
                    </p>

                </CardContent>

            </Card>

            <Card>

                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">

                    <div className="space-y-1">

                        <CardTitle>
                            Credential Validation
                        </CardTitle>

                        <CardDescription>
                            Verify access to MongoDB Atlas Administration APIs.
                        </CardDescription>

                    </div>

                    <Button
                        variant="outline"
                        disabled={isBusy || !account.enabled}
                        onClick={() => void onValidate()}
                    >

                        {isValidating ? (
                            <Loader2 className="mr-2 size-4 animate-spin" />
                        ) : (
                            <ShieldCheck className="mr-2 size-4" />
                        )}

                        {isValidating
                            ? "Validating..."
                            : "Validate Credentials"}

                    </Button>

                </CardHeader>

                <CardContent className="space-y-4">

                    <div>

                        <p className="text-xs text-muted-foreground">
                            Last Validated
                        </p>

                        <p className="mt-1 text-sm font-medium">
                            {formatAtlasDateTime(account.lastValidatedAt)}
                        </p>

                    </div>

                    {validationResult && (
                        <Alert
                            variant={
                                validationResult.valid
                                    ? "default"
                                    : "destructive"
                            }
                        >

                            <ShieldCheck className="size-4" />

                            <AlertTitle>

                                {validationResult.valid
                                    ? "Validation Successful"
                                    : "Validation Failed"}

                            </AlertTitle>

                            <AlertDescription>

                                <div className="space-y-2">

                                    <AtlasAccountStatusBadge
                                        status={validationResult.status}
                                    />

                                    <p>
                                        {validationResult.valid
                                            ? "Atlas API access was verified."
                                            : "Check credentials, permissions and API access restrictions."}
                                    </p>

                                    <p className="text-xs">
                                        Checked: {
                                            formatAtlasDateTime(
                                                validationResult.checkedAt,
                                            )
                                        }
                                    </p>

                                </div>

                            </AlertDescription>

                        </Alert>
                    )}

                </CardContent>

            </Card>

        </div>
    );
}
