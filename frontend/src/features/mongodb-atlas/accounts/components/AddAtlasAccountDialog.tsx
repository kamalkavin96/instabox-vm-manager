import {
    useEffect,
    useId,
    useRef,
    useState,
} from "react";

import type {
    FormEvent,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import {
    Database,
    Building2,
    FolderTree,
    Server,
    Loader2,
    Plus,
    CheckCircle2,
    AlertCircle,
    ArrowRight,
    ShieldCheck,
} from "lucide-react";

import {
    toast,
} from "sonner";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import {
    Button,
} from "@/components/ui/button";

import {
    Input,
} from "@/components/ui/input";

import {
    Label,
} from "@/components/ui/label";

import {
    Textarea,
} from "@/components/ui/textarea";

import {
    Alert,
    AlertTitle,
    AlertDescription,
} from "@/components/ui/alert";

import {
    Separator,
} from "@/components/ui/separator";

import {
    ATLAS_ROUTES,
} from "../../common/constants/atlas.routes";

import {

    getAtlasErrorMessage,

    getAtlasFieldErrors,

} from "../../common/utils/atlasError.utils";

import {
    useCreateAtlasAccountMutation,
} from "../api/atlasAccountApi";

import {
    useAtlasAccountForm,
} from "../hooks/useAtlasAccountForm";

import type {
    AtlasCreateAccountResponse,
} from "../types/atlasAccount.types";

import AtlasAccountCredentialsForm
    from "./AtlasAccountCredentialsForm";

import AtlasAccountImportResult
    from "./AtlasAccountImportResult";


// ==================================================
// COMPONENT PROPS
// ==================================================

interface AddAtlasAccountDialogProps {

    open: boolean;

    onOpenChange: (open: boolean) => void;

    onSuccess?: (
        result: AtlasCreateAccountResponse,
    ) => void;

}


// ==================================================
// AUTOMATIC IMPORT RESOURCES
// ==================================================

const IMPORT_RESOURCES = [

    {
        title: "Organizations",
        icon: Building2,
    },

    {
        title: "Projects",
        icon: FolderTree,
    },

    {
        title: "Clusters",
        icon: Server,
    },

];


// ==================================================
// COMPONENT
// ==================================================

export default function AddAtlasAccountDialog({

    open,

    onOpenChange,

    onSuccess,

}: AddAtlasAccountDialogProps) {

    const navigate = useNavigate();

    const formId = useId();

    const accountNameId = `${formId}-account-name`;

    const descriptionId = `${formId}-description`;


    // ==============================================
    // FORM
    // ==============================================

    const {

        values,

        errors,

        setField,

        setAuthType,

        validate,

        buildRequest,

        clearCredentials,

        applyFieldErrors,

        reset: resetForm,

    } = useAtlasAccountForm();


    // ==============================================
    // API MUTATION
    // ==============================================

    const [

        createAccount,

        {
            isLoading: isCreating,
            reset: resetMutation,
        },

    ] = useCreateAtlasAccountMutation();


    // ==============================================
    // LOCAL STATE
    // ==============================================

    const [result, setResult] =
        useState<AtlasCreateAccountResponse | null>(
            null,
        );

    const [submitError, setSubmitError] =
        useState<string | null>(null);

    const submittingRef = useRef(false);


    // ==============================================
    // RESET WHEN DIALOG CLOSES
    // ==============================================

    useEffect(() => {

        if (!open && !isCreating) {

            resetForm();

            resetMutation();

            setResult(null);

            setSubmitError(null);

        }

    }, [

        open,

        isCreating,

        resetForm,

        resetMutation,

    ]);


    // ==============================================
    // CLOSE DIALOG
    // ==============================================

    const handleOpenChange = (nextOpen: boolean) => {

        if (
            !nextOpen
            && (isCreating || submittingRef.current)
        ) {

            return;

        }

        if (!nextOpen) {

            resetForm();

            resetMutation();

            setResult(null);

            setSubmitError(null);

        }

        onOpenChange(nextOpen);

    };


    // ==============================================
    // SUBMIT
    // ==============================================

    const handleSubmit = async (

        event: FormEvent<HTMLFormElement>,

    ) => {

        event.preventDefault();


        if (
            isCreating
            || submittingRef.current
            || result
        ) {

            return;

        }


        setSubmitError(null);


        // Validate form

        if (!validate()) {

            return;

        }


        submittingRef.current = true;

        let response: AtlasCreateAccountResponse;


        try {

            // Build request

            const request = buildRequest();


            // Execute backend API

            response = await createAccount(
                request,
            ).unwrap();


            if (!response.success) {

                setSubmitError(

                    response.message
                    || "Unable to add Atlas account.",

                );

                return;

            }


            // Store result

            setResult(response);


            // Clear all credential fields

            clearCredentials();


        } catch (error: unknown) {

            const fieldErrors =
                getAtlasFieldErrors(error);

            if (fieldErrors) {

                applyFieldErrors(fieldErrors);

            }


            const message = getAtlasErrorMessage(

                error,

                "Unable to add MongoDB Atlas account.",

            );

            setSubmitError(message);

            toast.error(message);

            return;


        } finally {

            submittingRef.current = false;

            resetMutation();

        }


        // ==========================================
        // SUCCESS NOTIFICATION
        // ==========================================

        const syncStatus =
            response.synchronization.syncStatus;


        if (syncStatus === "SUCCESS") {

            toast.success(

                "MongoDB Atlas account added successfully.",

            );

        } else if (syncStatus === "PARTIAL_SUCCESS") {

            toast.warning(

                "Account added with synchronization warnings.",

            );

        } else if (syncStatus === "FAILED") {

            toast.warning(

                "Account saved, but resource synchronization failed.",

            );

        } else {

            toast.info(

                "Account saved. Review synchronization status.",

            );

        }


        // Notify parent after the API operation

        onSuccess?.(response);

    };


    // ==============================================
    // VIEW ACCOUNT
    // ==============================================

    const handleViewAccount = () => {

        if (!result) {

            return;

        }

        const accountId = result.account.id;

        handleOpenChange(false);

        navigate(

            ATLAS_ROUTES.ACCOUNT_DETAILS(accountId),

        );

    };


    // ==============================================
    // RENDER
    // ==============================================

    return (

        <Dialog

            open={open}

            onOpenChange={handleOpenChange}

        >

            <DialogContent

                className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"

                onEscapeKeyDown={event => {

                    if (isCreating || submittingRef.current) {

                        event.preventDefault();

                    }

                }}

                onInteractOutside={event => {

                    if (isCreating || submittingRef.current) {

                        event.preventDefault();

                    }

                }}

            >

                {/* ================================ */}
                {/* HEADER                           */}
                {/* ================================ */}

                <DialogHeader className="border-b p-6">

                    <div className="flex items-start gap-3">

                        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10">

                            {result ? (

                                <CheckCircle2 className="size-6 text-emerald-600" />

                            ) : (

                                <Database className="size-6 text-emerald-600" />

                            )}

                        </div>

                        <div className="space-y-1">

                            <DialogTitle>

                                {result

                                    ? "Atlas Account Import Result"

                                    : "Add MongoDB Atlas Account"

                                }

                            </DialogTitle>

                            <DialogDescription>

                                {result

                                    ? "Review your account and imported Atlas resources."

                                    : "Connect your Atlas account and automatically import accessible resources."

                                }

                            </DialogDescription>

                        </div>

                    </div>

                </DialogHeader>


                {/* ================================ */}
                {/* IMPORT RESULT                    */}
                {/* ================================ */}

                {result ? (

                    <>

                        <div className="min-h-0 flex-1 overflow-y-auto p-6">

                            <AtlasAccountImportResult

                                result={result}

                            />

                        </div>

                        <DialogFooter className="border-t p-4">

                            <Button

                                type="button"

                                variant="outline"

                                onClick={() =>
                                    handleOpenChange(false)
                                }

                            >

                                Done

                            </Button>

                            <Button

                                type="button"

                                onClick={handleViewAccount}

                            >

                                View Account

                                <ArrowRight className="ml-2 size-4" />

                            </Button>

                        </DialogFooter>

                    </>

                ) : (

                    <form

                        className="flex min-h-0 flex-1 flex-col"

                        onSubmit={handleSubmit}

                        noValidate

                    >

                        {/* ======================== */}
                        {/* FORM CONTENT             */}
                        {/* ======================== */}

                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">

                            {/* Submit Error */}

                            {submitError && (

                                <Alert variant="destructive">

                                    <AlertCircle className="size-4" />

                                    <AlertTitle>

                                        Unable to add account

                                    </AlertTitle>

                                    <AlertDescription className="break-words">

                                        {submitError}

                                    </AlertDescription>

                                </Alert>

                            )}


                            {/* Account Name */}

                            <div className="space-y-2">

                                <Label htmlFor={accountNameId}>

                                    Account Name

                                    <span className="ml-1 text-destructive">

                                        *

                                    </span>

                                </Label>

                                <Input

                                    id={accountNameId}

                                    value={values.accountName}

                                    placeholder="e.g. Development Atlas"

                                    disabled={isCreating}

                                    aria-invalid={
                                        Boolean(errors.accountName)
                                    }

                                    onChange={event =>

                                        setField(

                                            "accountName",

                                            event.target.value,

                                        )

                                    }

                                />

                                {errors.accountName && (

                                    <p className="text-xs text-destructive">

                                        {errors.accountName}

                                    </p>

                                )}

                                <p className="text-xs text-muted-foreground">

                                    A local name to identify this
                                    Atlas credential profile.

                                </p>

                            </div>


                            {/* Description */}

                            <div className="space-y-2">

                                <Label htmlFor={descriptionId}>

                                    Description

                                    <span className="ml-2 text-xs font-normal text-muted-foreground">

                                        Optional

                                    </span>

                                </Label>

                                <Textarea

                                    id={descriptionId}

                                    value={values.description}

                                    placeholder="Enter account description"

                                    disabled={isCreating}

                                    rows={3}

                                    aria-invalid={
                                        Boolean(errors.description)
                                    }

                                    className="resize-none"

                                    onChange={event =>

                                        setField(

                                            "description",

                                            event.target.value,

                                        )

                                    }

                                />

                                {errors.description && (

                                    <p className="text-xs text-destructive">

                                        {errors.description}

                                    </p>

                                )}

                            </div>


                            <Separator />


                            {/* Credentials */}

                            <AtlasAccountCredentialsForm

                                values={values}

                                errors={errors}

                                disabled={isCreating}

                                onAuthTypeChange={setAuthType}

                                onFieldChange={setField}

                            />


                            <Separator />


                            {/* Automatic Resource Import */}

                            <div className="space-y-3">

                                <div>

                                    <h3 className="text-sm font-semibold">

                                        Automatic Resource Import

                                    </h3>

                                    <p className="mt-1 text-xs text-muted-foreground">

                                        Resources accessible to these
                                        credentials will be imported
                                        automatically.

                                    </p>

                                </div>

                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">

                                    {IMPORT_RESOURCES.map(resource => {

                                        const Icon = resource.icon;

                                        return (

                                            <div

                                                key={resource.title}

                                                className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3"

                                            >

                                                <Icon className="size-4 shrink-0 text-muted-foreground" />

                                                <span className="flex-1 text-xs font-medium">

                                                    {resource.title}

                                                </span>

                                                <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />

                                            </div>

                                        );

                                    })}

                                </div>

                            </div>


                            {/* Security Information */}

                            <div className="flex items-start gap-2 rounded-lg border bg-muted/30 p-3">

                                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />

                                <p className="text-xs leading-relaxed text-muted-foreground">

                                    Credentials are submitted to your
                                    Cloud Manager backend for
                                    authentication and encrypted
                                    storage. Use a secure HTTPS
                                    connection when submitting secrets.

                                </p>

                            </div>


                            {/* Loading State */}

                            {isCreating && (

                                <div

                                    role="status"

                                    aria-live="polite"

                                    className="flex items-start gap-3 rounded-lg border border-blue-500/20 bg-blue-500/5 p-4"

                                >

                                    <Loader2 className="mt-0.5 size-5 shrink-0 animate-spin text-blue-500" />

                                    <div className="space-y-1">

                                        <p className="text-sm font-medium">

                                            Connecting to MongoDB Atlas

                                        </p>

                                        <p className="text-xs text-muted-foreground">

                                            Validating credentials and
                                            importing organizations,
                                            projects and clusters.

                                            This may take a few moments.

                                        </p>

                                    </div>

                                </div>

                            )}

                        </div>


                        {/* ======================== */}
                        {/* FOOTER                   */}
                        {/* ======================== */}

                        <DialogFooter className="border-t p-4">

                            <Button

                                type="button"

                                variant="outline"

                                disabled={isCreating}

                                onClick={() =>
                                    handleOpenChange(false)
                                }

                            >

                                Cancel

                            </Button>

                            <Button

                                type="submit"

                                disabled={isCreating}

                            >

                                {isCreating ? (

                                    <>

                                        <Loader2 className="mr-2 size-4 animate-spin" />

                                        Adding & Importing...

                                    </>

                                ) : (

                                    <>

                                        <Plus className="mr-2 size-4" />

                                        Add & Import

                                    </>

                                )}

                            </Button>

                        </DialogFooter>

                    </form>

                )}

            </DialogContent>

        </Dialog>

    );

}