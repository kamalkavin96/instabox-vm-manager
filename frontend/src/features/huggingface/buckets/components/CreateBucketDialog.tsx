import { useState, type FormEvent } from "react";

import {
    Database,
    Globe,
    Lock,
    Loader2,
    Info,
    Plus,
    Cloud,
    MapPin,
    AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    useGetHuggingFaceAccountsQuery,
} from "../../accounts/api/huggingFaceAccountApi";

import {
    useCreateHuggingFaceBucketMutation,
} from "../api/huggingFaceBucketApi";

import type {
    HuggingFaceBucket,
    HuggingFaceBucketCdnRegion,
} from "../types/bucket.types";

// --------------------------------------------------
// Types
// --------------------------------------------------

interface CreateBucketDialogProps {

    open: boolean;

    onOpenChange: (open: boolean) => void;

    defaultAccountId?: string;

    onSuccess?: (bucket: HuggingFaceBucket) => void;

}

type BucketVisibility = "private" | "public";

type BucketRegion = "default" | "us" | "eu";

// --------------------------------------------------
// Bucket validation constants
// --------------------------------------------------

const BUCKET_NAME_PATTERN =
    /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

const BUCKET_NAME_MAX_LENGTH = 96;

// --------------------------------------------------
// Primary storage regions
// --------------------------------------------------

const BUCKET_REGIONS = [

    {
        value: "default",
        label: "Default Region",
    },

    {
        value: "us",
        label: "United States (US)",
    },

    {
        value: "eu",
        label: "Europe (EU)",
    },

] as const;

// --------------------------------------------------
// CDN pre-warming regions
// --------------------------------------------------

const CDN_REGIONS = [

    {
        id: "gcp-us",
        provider: "gcp",
        region: "us",
        label: "GCP — US East",
        location: "South Carolina",
    },

    {
        id: "gcp-eu",
        provider: "gcp",
        region: "eu",
        label: "GCP — EU West",
        location: "Netherlands",
    },

    {
        id: "aws-us",
        provider: "aws",
        region: "us",
        label: "AWS — US East",
        location: "Virginia",
    },

    {
        id: "aws-eu",
        provider: "aws",
        region: "eu",
        label: "AWS — EU West",
        location: "Ireland",
    },

] as const;

type CdnRegionId = typeof CDN_REGIONS[number]["id"];

const ALL_CDN_REGION_IDS: CdnRegionId[] =
    CDN_REGIONS.map(region => region.id);

// --------------------------------------------------
// Error handling
// --------------------------------------------------

function getErrorMessage(error: unknown): string {

    if (typeof error === "object" && error !== null) {

        if ("data" in error) {

            const data = error.data;

            if (typeof data === "string") {

                return data;

            }

            if (typeof data === "object" && data !== null) {

                if (
                    "message" in data &&
                    typeof data.message === "string"
                ) {

                    return data.message;

                }

                if (
                    "detail" in data &&
                    typeof data.detail === "string"
                ) {

                    return data.detail;

                }

            }

        }

        if (
            "status" in error &&
            error.status === "FETCH_ERROR"
        ) {

            return "Unable to connect to the backend.";

        }

    }

    return "Failed to create bucket.";

}

// --------------------------------------------------
// Component
// --------------------------------------------------

export default function CreateBucketDialog({

    open,

    onOpenChange,

    defaultAccountId,

    onSuccess,

}: CreateBucketDialogProps) {

    // --------------------------------------------------
    // Form state
    // --------------------------------------------------

    const [accountId, setAccountId] = useState(
        defaultAccountId && defaultAccountId !== "all"
            ? defaultAccountId
            : ""
    );

    const [bucketName, setBucketName] = useState("");

    const [visibility, setVisibility] =
        useState<BucketVisibility>("private");

    const [region, setRegion] =
        useState<BucketRegion>("default");

    const [selectedCdnRegions, setSelectedCdnRegions] =
        useState<CdnRegionId[]>([
            ...ALL_CDN_REGION_IDS,
        ]);

    const [formError, setFormError] =
        useState<string | null>(null);

    // --------------------------------------------------
    // Queries and mutations
    // --------------------------------------------------

    const {
        data: accounts = [],
        isLoading: accountsLoading,
        isError: accountsError,
        refetch: refetchAccounts,
    } = useGetHuggingFaceAccountsQuery(
        undefined,
        {
            skip: !open,
        }
    );

    const [
        createBucket,
        {
            isLoading: isCreating,
            reset: resetMutation,
        },
    ] = useCreateHuggingFaceBucketMutation();

    // --------------------------------------------------
    // Selected account
    // --------------------------------------------------

    const selectedAccount = accounts.find(
        account => account.accountId === accountId
    );

    const normalizedBucketName = bucketName.trim();

    // --------------------------------------------------
    // Validation
    // --------------------------------------------------

    const validBucketName =
        normalizedBucketName.length > 0 &&
        normalizedBucketName.length <= BUCKET_NAME_MAX_LENGTH &&
        BUCKET_NAME_PATTERN.test(normalizedBucketName);

    const canSubmit =
        Boolean(selectedAccount) &&
        validBucketName &&
        !accountsLoading &&
        !accountsError &&
        !isCreating;

    // --------------------------------------------------
    // CDN selection state
    // --------------------------------------------------

    const allCdnRegionsSelected =
        selectedCdnRegions.length === CDN_REGIONS.length;

    const someCdnRegionsSelected =
        selectedCdnRegions.length > 0 &&
        !allCdnRegionsSelected;

    // --------------------------------------------------
    // Select / deselect all CDN regions
    // --------------------------------------------------

    const handleSelectAllCdnRegions = (
        checked: boolean
    ) => {

        setSelectedCdnRegions(
            checked
                ? [...ALL_CDN_REGION_IDS]
                : []
        );

        setFormError(null);

    };

    // --------------------------------------------------
    // Select / deselect individual CDN region
    // --------------------------------------------------

    const handleCdnRegionChange = (
        regionId: CdnRegionId,
        checked: boolean
    ) => {

        setSelectedCdnRegions(previous => {

            if (checked) {

                return previous.includes(regionId)
                    ? previous
                    : [...previous, regionId];

            }

            return previous.filter(
                id => id !== regionId
            );

        });

        setFormError(null);

    };

    // --------------------------------------------------
    // Reset form
    // --------------------------------------------------

    const resetForm = () => {

        setAccountId(
            defaultAccountId && defaultAccountId !== "all"
                ? defaultAccountId
                : ""
        );

        setBucketName("");

        setVisibility("private");

        setRegion("default");

        setSelectedCdnRegions([...ALL_CDN_REGION_IDS]);

        setFormError(null);

        resetMutation();

    };

    // --------------------------------------------------
    // Dialog open / close
    // --------------------------------------------------

    const handleOpenChange = (nextOpen: boolean) => {

        if (isCreating) {
            return;
        }

        if (!nextOpen) {

            resetForm();

        }

        onOpenChange(nextOpen);

    };

    // --------------------------------------------------
    // Create bucket
    // --------------------------------------------------

    const handleSubmit = async (
        event: FormEvent<HTMLFormElement>
    ) => {

        event.preventDefault();

        if (!canSubmit) {
            return;
        }

        setFormError(null);

        // Build selected CDN configuration

        const cdn: HuggingFaceBucketCdnRegion[] =
            CDN_REGIONS

                .filter(region =>
                    selectedCdnRegions.includes(region.id)
                )

                .map(region => ({

                    provider: region.provider,

                    region: region.region,

                }));

        let createdBucket: HuggingFaceBucket;

        try {

            createdBucket = await createBucket({

                accountId,

                bucketName: normalizedBucketName,

                private: visibility === "private",

                ...(region !== "default"
                    ? { region }
                    : {}),

                cdn,

            }).unwrap();

        } catch (error) {

            const message = getErrorMessage(error);

            setFormError(message);

            toast.error(message);

            return;

        }

        toast.success("Bucket created successfully");

        resetForm();

        onOpenChange(false);

        onSuccess?.(createdBucket);

    };

    // --------------------------------------------------
    // Render
    // --------------------------------------------------

    return (

        <Dialog
            open={open}
            onOpenChange={handleOpenChange}
        >

            <DialogContent
                className="
                    flex
                    max-h-[90dvh]
                    flex-col
                    gap-0
                    overflow-hidden
                    p-0
                    sm:max-w-[640px]
                "
                onEscapeKeyDown={event => {

                    if (isCreating) {
                        event.preventDefault();
                    }

                }}
                onPointerDownOutside={event => {

                    if (isCreating) {
                        event.preventDefault();
                    }

                }}
            >

                {/* Dialog Header */}

                <DialogHeader className="shrink-0 border-b p-6">

                    <DialogTitle className="flex items-center gap-2">

                        <Database className="size-5" />

                        Create Bucket

                    </DialogTitle>

                    <DialogDescription>

                        Create a new Hugging Face storage bucket
                        and synchronize it with Cloud Manager.

                    </DialogDescription>

                </DialogHeader>

                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >

                    {/* Scrollable Form Content */}

                    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">

                        {/* Account */}

                        <div className="space-y-2">

                            <Label htmlFor="bucket-account">

                                Hugging Face Account

                                <span className="ml-1 text-destructive">
                                    *
                                </span>

                            </Label>

                            <Select
                                value={accountId}
                                onValueChange={value => {

                                    setAccountId(value);

                                    setFormError(null);

                                }}
                                disabled={
                                    accountsLoading ||
                                    accountsError ||
                                    isCreating
                                }
                            >

                                <SelectTrigger
                                    id="bucket-account"
                                    className="w-full"
                                >

                                    <SelectValue
                                        placeholder={
                                            accountsLoading
                                                ? "Loading accounts..."
                                                : "Select account"
                                        }
                                    />

                                </SelectTrigger>

                                <SelectContent>

                                    {accounts.map(account => (

                                        <SelectItem
                                            key={account.accountId}
                                            value={account.accountId}
                                        >

                                            {account.email || account.name}

                                        </SelectItem>

                                    ))}

                                </SelectContent>

                            </Select>

                            {accountsError && (

                                <div className="flex items-center justify-between gap-2">

                                    <p className="text-xs text-destructive">

                                        Failed to load accounts.

                                    </p>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => refetchAccounts()}
                                    >

                                        Retry

                                    </Button>

                                </div>

                            )}

                            {!accountsLoading &&
                                !accountsError &&
                                accounts.length === 0 && (

                                    <p className="text-xs text-muted-foreground">

                                        Register a Hugging Face account first.

                                    </p>

                                )}

                        </div>

                        {/* Bucket Name */}

                        <div className="space-y-2">

                            <Label htmlFor="bucket-name">

                                Bucket Name

                                <span className="ml-1 text-destructive">
                                    *
                                </span>

                            </Label>

                            <Input
                                id="bucket-name"
                                placeholder="application-backup"
                                value={bucketName}
                                onChange={event => {

                                    setBucketName(event.target.value);

                                    setFormError(null);

                                }}
                                disabled={isCreating}
                                maxLength={BUCKET_NAME_MAX_LENGTH}
                                autoComplete="off"
                                spellCheck={false}
                                required
                                aria-invalid={
                                    bucketName.length > 0 &&
                                    !validBucketName
                                }
                            />

                            {bucketName.length > 0 &&
                                !validBucketName ? (

                                <p className="text-xs text-destructive">

                                    Enter a valid bucket name using letters,
                                    numbers, hyphens, underscores or dots.

                                </p>

                            ) : (

                                <p className="text-xs text-muted-foreground">

                                    Maximum {BUCKET_NAME_MAX_LENGTH} characters.

                                </p>

                            )}

                        </div>

                        {/* Bucket Identifier Preview */}

                        {selectedAccount?.name &&
                            normalizedBucketName && (

                                <div className="space-y-1 rounded-lg border bg-muted/40 p-3">

                                    <p className="text-xs text-muted-foreground">

                                        Bucket Identifier

                                    </p>

                                    <p className="break-all font-mono text-sm font-medium">

                                        {selectedAccount.name}/{normalizedBucketName}

                                    </p>

                                </div>

                            )}

                        {/* Visibility and Primary Storage Region */}

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                            {/* Visibility */}

                            <div className="space-y-2">

                                <Label htmlFor="bucket-visibility">

                                    Visibility

                                    <span className="ml-1 text-destructive">
                                        *
                                    </span>

                                </Label>

                                <Select
                                    value={visibility}
                                    onValueChange={value => {

                                        setVisibility(
                                            value as BucketVisibility
                                        );

                                        setFormError(null);

                                    }}
                                    disabled={isCreating}
                                >

                                    <SelectTrigger
                                        id="bucket-visibility"
                                        className="w-full"
                                    >

                                        <SelectValue />

                                    </SelectTrigger>

                                    <SelectContent>

                                        <SelectItem value="private">

                                            <div className="flex items-center gap-2">

                                                <Lock className="size-4 text-amber-500" />

                                                Private

                                            </div>

                                        </SelectItem>

                                        <SelectItem value="public">

                                            <div className="flex items-center gap-2">

                                                <Globe className="size-4 text-emerald-500" />

                                                Public

                                            </div>

                                        </SelectItem>

                                    </SelectContent>

                                </Select>

                                <p className="text-xs text-muted-foreground">

                                    {visibility === "private"
                                        ? "Only authorized users can access this bucket."
                                        : "Bucket contents may be accessible publicly."}

                                </p>

                            </div>

                            {/* Primary Storage Region */}

                            <div className="space-y-2">

                                <Label htmlFor="bucket-region">

                                    Storage Region

                                </Label>

                                <Select
                                    value={region}
                                    onValueChange={value => {

                                        setRegion(value as BucketRegion);

                                        setFormError(null);

                                    }}
                                    disabled={isCreating}
                                >

                                    <SelectTrigger
                                        id="bucket-region"
                                        className="w-full"
                                    >

                                        <SelectValue />

                                    </SelectTrigger>

                                    <SelectContent>

                                        {BUCKET_REGIONS.map(item => (

                                            <SelectItem
                                                key={item.value}
                                                value={item.value}
                                            >

                                                {item.label}

                                            </SelectItem>

                                        ))}

                                    </SelectContent>

                                </Select>

                                <p className="text-xs text-muted-foreground">

                                    Primary storage location.

                                </p>

                            </div>

                        </div>

                        {region !== "default" && (

                            <div className="flex items-start gap-2 rounded-lg border border-blue-500/20 bg-blue-500/5 p-3">

                                <Info className="mt-0.5 size-4 shrink-0 text-blue-500" />

                                <p className="text-xs text-muted-foreground">

                                    Explicit region selection may require
                                    an eligible Hugging Face subscription.

                                </p>

                            </div>

                        )}

                        {/* CDN Pre-warming */}

                        <div className="space-y-3 border-t pt-5">

                            <div className="flex items-center justify-between gap-2">

                                <div className="flex items-center gap-2">

                                    <Cloud className="size-4" />

                                    <h3 className="text-sm font-semibold">

                                        CDN Pre-warming

                                    </h3>

                                </div>

                                <span className="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">

                                    {selectedCdnRegions.length} / {CDN_REGIONS.length} selected

                                </span>

                            </div>

                            <p className="text-xs leading-relaxed text-muted-foreground">

                                Pre-warm your bucket on specific cloud regions
                                for faster downloads. Files are replicated to
                                edge nodes closest to your users.

                            </p>

                            {/* Select All Regions */}

                            <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">

                                <Checkbox
                                    id="select-all-cdn"
                                    checked={
                                        allCdnRegionsSelected
                                            ? true
                                            : someCdnRegionsSelected
                                                ? "indeterminate"
                                                : false
                                    }
                                    onCheckedChange={checked =>
                                        handleSelectAllCdnRegions(
                                            checked === true
                                        )
                                    }
                                    disabled={isCreating}
                                />

                                <Label
                                    htmlFor="select-all-cdn"
                                    className="flex-1 cursor-pointer"
                                >

                                    Select All Regions

                                </Label>

                                <span className="text-xs text-muted-foreground">

                                    {CDN_REGIONS.length} regions

                                </span>

                            </div>

                            {/* CDN Region Cards */}

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                                {CDN_REGIONS.map(cdnRegion => {

                                    const checked =
                                        selectedCdnRegions.includes(
                                            cdnRegion.id
                                        );

                                    return (

                                        <div
                                            key={cdnRegion.id}
                                            className={`
                                                flex items-start gap-3
                                                rounded-lg border p-3
                                                transition-colors
                                                ${
                                                    checked
                                                        ? "border-primary/50 bg-primary/5"
                                                        : "bg-card hover:bg-muted/40"
                                                }
                                                ${
                                                    isCreating
                                                        ? "opacity-60"
                                                        : ""
                                                }
                                            `}
                                        >

                                            <Checkbox
                                                id={`cdn-${cdnRegion.id}`}
                                                checked={checked}
                                                onCheckedChange={value =>
                                                    handleCdnRegionChange(
                                                        cdnRegion.id,
                                                        value === true
                                                    )
                                                }
                                                disabled={isCreating}
                                                className="mt-1"
                                            />

                                            <Label
                                                htmlFor={`cdn-${cdnRegion.id}`}
                                                className={`
                                                    min-w-0 flex-1
                                                    flex-col items-start gap-1
                                                    ${
                                                        isCreating
                                                            ? "cursor-not-allowed"
                                                            : "cursor-pointer"
                                                    }
                                                `}
                                            >

                                                <div className="flex items-center gap-2">

                                                    <Cloud
                                                        className={`size-4 shrink-0 ${
                                                            cdnRegion.provider === "gcp"
                                                                ? "text-blue-500"
                                                                : "text-orange-500"
                                                        }`}
                                                    />

                                                    <span className="text-sm font-medium">

                                                        {cdnRegion.label}

                                                    </span>

                                                </div>

                                                <div className="flex items-center gap-1 text-xs font-normal text-muted-foreground">

                                                    <MapPin className="size-3 shrink-0" />

                                                    {cdnRegion.location}

                                                </div>

                                            </Label>

                                        </div>

                                    );

                                })}

                            </div>

                            {/* No CDN Regions Selected */}

                            {selectedCdnRegions.length === 0 && (

                                <div className="flex items-start gap-2 rounded-lg border bg-muted/30 p-3">

                                    <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />

                                    <p className="text-xs text-muted-foreground">

                                        CDN pre-warming is disabled.
                                        The bucket will be created without
                                        additional CDN regions.

                                    </p>

                                </div>

                            )}

                            {/* CDN Billing Warning */}

                            {selectedCdnRegions.length > 0 && (

                                <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">

                                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />

                                    <div className="space-y-1">

                                        <p className="text-xs font-medium text-amber-600 dark:text-amber-400">

                                            Additional CDN charges may apply

                                        </p>

                                        <p className="text-xs leading-relaxed text-muted-foreground">

                                            Storage is included in your plan.
                                            CDN pre-warming is billed per region.

                                            You have selected{" "}
                                            {selectedCdnRegions.length}{" "}
                                            {selectedCdnRegions.length === 1
                                                ? "region."
                                                : "regions."}

                                        </p>

                                        <a
                                            href="https://huggingface.co/pricing#storage"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-primary underline underline-offset-4"
                                        >

                                            View Pricing

                                        </a>

                                    </div>

                                </div>

                            )}

                        </div>

                        {/* API Error */}

                        {formError && (

                            <div
                                role="alert"
                                className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                            >

                                {formError}

                            </div>

                        )}

                    </div>

                    {/* Fixed Dialog Footer */}

                    <DialogFooter className="shrink-0 gap-2 border-t bg-background p-4 sm:px-6">

                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleOpenChange(false)}
                            disabled={isCreating}
                        >

                            Cancel

                        </Button>

                        <Button
                            type="submit"
                            disabled={!canSubmit}
                        >

                            {isCreating ? (

                                <Loader2 className="size-4 animate-spin" />

                            ) : (

                                <Plus className="size-4" />

                            )}

                            {isCreating
                                ? "Creating Bucket..."
                                : "Create Bucket"}

                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>

        </Dialog>

    );

}