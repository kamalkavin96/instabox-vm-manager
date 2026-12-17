import {
    useId,
    useState,
} from "react";

import {
    KeyRound,
    ShieldCheck,
    Eye,
    EyeOff,
    Info,
} from "lucide-react";

import {
    Input,
} from "@/components/ui/input";

import {
    Label,
} from "@/components/ui/label";

import {
    Button,
} from "@/components/ui/button";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    Alert,
    AlertDescription,
} from "@/components/ui/alert";

import type {
    AtlasAuthType,
} from "../../common/types/atlas.enums";

import type {

    AtlasAccountFormValues,

    AtlasAccountFormErrors,

} from "../utils/atlasAccountValidation.utils";


// ==================================================
// SECRET INPUT
// ==================================================

interface SecretInputProps {

    id: string;

    value: string;

    placeholder?: string;

    disabled?: boolean;

    error?: string;

    onChange: (value: string) => void;

}


function SecretInput({

    id,

    value,

    placeholder,

    disabled,

    error,

    onChange,

}: SecretInputProps) {

    const [visible, setVisible] = useState(false);

    return (

        <div className="space-y-1.5">

            <div className="relative">

                <Input

                    id={id}

                    type={visible ? "text" : "password"}

                    value={value}

                    placeholder={placeholder}

                    disabled={disabled}

                    autoComplete="off"

                    spellCheck={false}

                    autoCapitalize="none"

                    aria-invalid={Boolean(error)}

                    aria-describedby={
                        error ? `${id}-error` : undefined
                    }

                    className="pr-10 font-mono"

                    onChange={event =>
                        onChange(event.target.value)
                    }

                />

                <Button

                    type="button"

                    variant="ghost"

                    size="icon"

                    disabled={disabled}

                    className="absolute right-0 top-0 h-full w-10"

                    aria-label={
                        visible
                            ? "Hide credential"
                            : "Show credential"
                    }

                    aria-pressed={visible}

                    onClick={() =>
                        setVisible(previous => !previous)
                    }

                >

                    {visible ? (

                        <EyeOff className="size-4" />

                    ) : (

                        <Eye className="size-4" />

                    )}

                </Button>

            </div>

            {error && (

                <p

                    id={`${id}-error`}

                    className="text-xs text-destructive"

                >

                    {error}

                </p>

            )}

        </div>

    );

}


// ==================================================
// COMPONENT PROPS
// ==================================================

type CredentialField =

    | "publicKey"

    | "privateKey"

    | "clientId"

    | "clientSecret";


interface AtlasAccountCredentialsFormProps {

    values: AtlasAccountFormValues;

    errors: AtlasAccountFormErrors;

    disabled?: boolean;

    onAuthTypeChange: (authType: AtlasAuthType) => void;

    onFieldChange: (

        field: CredentialField,

        value: string,

    ) => void;

}


// ==================================================
// CREDENTIALS FORM
// ==================================================

export default function AtlasAccountCredentialsForm({

    values,

    errors,

    disabled = false,

    onAuthTypeChange,

    onFieldChange,

}: AtlasAccountCredentialsFormProps) {

    const formId = useId();

    const authTypeId = `${formId}-auth-type`;

    const publicKeyId = `${formId}-public-key`;

    const privateKeyId = `${formId}-private-key`;

    const clientIdInputId = `${formId}-client-id`;

    const clientSecretId = `${formId}-client-secret`;


    return (

        <div className="space-y-5">

            {/* Authentication Type */}

            <div className="space-y-2">

                <Label htmlFor={authTypeId}>

                    Authentication Type

                    <span className="ml-1 text-destructive">

                        *

                    </span>

                </Label>

                <Select

                    value={values.authType}

                    disabled={disabled}

                    onValueChange={value => {

                        if (
                            value === "API_KEY"
                            || value === "SERVICE_ACCOUNT"
                        ) {

                            onAuthTypeChange(value);

                        }

                    }}

                >

                    <SelectTrigger

                        id={authTypeId}

                        className="w-full"

                        aria-invalid={Boolean(errors.authType)}

                    >

                        <SelectValue
                            placeholder="Select authentication type"
                        />

                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="API_KEY">

                            <div className="flex items-center gap-2">

                                <KeyRound className="size-4" />

                                API Key

                            </div>

                        </SelectItem>

                        <SelectItem value="SERVICE_ACCOUNT">

                            <div className="flex items-center gap-2">

                                <ShieldCheck className="size-4" />

                                Service Account

                            </div>

                        </SelectItem>

                    </SelectContent>

                </Select>

                {errors.authType && (

                    <p className="text-xs text-destructive">

                        {errors.authType}

                    </p>

                )}

            </div>


            {/* API Key Authentication */}

            {values.authType === "API_KEY" && (

                <div className="space-y-4">

                    <div className="space-y-2">

                        <Label htmlFor={publicKeyId}>

                            Public Key

                            <span className="ml-1 text-destructive">

                                *

                            </span>

                        </Label>

                        <Input

                            id={publicKeyId}

                            value={values.publicKey}

                            placeholder="Enter Atlas public key"

                            disabled={disabled}

                            autoComplete="off"

                            spellCheck={false}

                            autoCapitalize="none"

                            className="font-mono"

                            aria-invalid={
                                Boolean(errors.publicKey)
                            }

                            onChange={event =>

                                onFieldChange(

                                    "publicKey",

                                    event.target.value,

                                )

                            }

                        />

                        {errors.publicKey && (

                            <p className="text-xs text-destructive">

                                {errors.publicKey}

                            </p>

                        )}

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor={privateKeyId}>

                            Private Key

                            <span className="ml-1 text-destructive">

                                *

                            </span>

                        </Label>

                        <SecretInput

                            id={privateKeyId}

                            value={values.privateKey}

                            placeholder="Enter Atlas private key"

                            disabled={disabled}

                            error={errors.privateKey}

                            onChange={value =>

                                onFieldChange(

                                    "privateKey",

                                    value,

                                )

                            }

                        />

                    </div>

                </div>

            )}


            {/* Service Account Authentication */}

            {values.authType === "SERVICE_ACCOUNT" && (

                <div className="space-y-4">

                    <div className="space-y-2">

                        <Label htmlFor={clientIdInputId}>

                            Client ID

                            <span className="ml-1 text-destructive">

                                *

                            </span>

                        </Label>

                        <Input

                            id={clientIdInputId}

                            value={values.clientId}

                            placeholder="Enter service account client ID"

                            disabled={disabled}

                            autoComplete="off"

                            spellCheck={false}

                            autoCapitalize="none"

                            className="font-mono"

                            aria-invalid={
                                Boolean(errors.clientId)
                            }

                            onChange={event =>

                                onFieldChange(

                                    "clientId",

                                    event.target.value,

                                )

                            }

                        />

                        {errors.clientId && (

                            <p className="text-xs text-destructive">

                                {errors.clientId}

                            </p>

                        )}

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor={clientSecretId}>

                            Client Secret

                            <span className="ml-1 text-destructive">

                                *

                            </span>

                        </Label>

                        <SecretInput

                            id={clientSecretId}

                            value={values.clientSecret}

                            placeholder="Enter service account client secret"

                            disabled={disabled}

                            error={errors.clientSecret}

                            onChange={value =>

                                onFieldChange(

                                    "clientSecret",

                                    value,

                                )

                            }

                        />

                    </div>

                </div>

            )}


            {/* Authentication Information */}

            <Alert>

                <Info className="size-4" />

                <AlertDescription className="text-xs">

                    {values.authType === "API_KEY"

                        ? "API Key authentication uses the Atlas public and private keys to access the Atlas Administration API."

                        : "Service Account authentication uses OAuth client credentials to access the Atlas Administration API."

                    }

                    {" "}

                    These credentials are different from MongoDB
                    database usernames and passwords.

                </AlertDescription>

            </Alert>

        </div>

    );

}