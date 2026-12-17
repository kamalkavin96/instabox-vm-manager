import { useState } from "react";

import {
    Eye,
    EyeOff,
    ShieldCheck,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import type {
    AtlasSupportedDatabaseAuthType,
} from "../types/atlasConnection.types";

import type {
    AtlasConnectionFormState,
} from "../hooks/useAtlasConnectionForm";

interface Props {
    form: AtlasConnectionFormState;
    disabled?: boolean;
    passwordConfigured?: boolean;
}

export default function AtlasConnectionCredentialsForm({
    form,
    disabled = false,
    passwordConfigured = false,
}: Props) {

    const [showPassword, setShowPassword] =
        useState(false);

    const { values, errors, setField } = form;

    return (
        <section className="space-y-4 rounded-lg border p-4">

            <h3 className="flex items-center gap-2 font-medium">

                <ShieldCheck className="size-4" />

                Database Authentication

            </h3>

            <div className="space-y-2">

                <Label htmlFor="atlas-auth-type">
                    Authentication Type
                </Label>

                <Select
                    value={values.authType}
                    disabled={disabled}
                    onValueChange={value =>
                        setField(
                            "authType",
                            value as AtlasSupportedDatabaseAuthType,
                        )
                    }
                >

                    <SelectTrigger id="atlas-auth-type">
                        <SelectValue />
                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="USERNAME_PASSWORD">
                            Username & Password
                        </SelectItem>

                        <SelectItem
                            value="URI_EMBEDDED"
                            disabled={
                                values.connectionType === "HOST_PORT"
                            }
                        >
                            Embedded URI Credentials
                        </SelectItem>

                        <SelectItem value="NONE">
                            No Authentication
                        </SelectItem>

                    </SelectContent>

                </Select>

                {errors.authType && (
                    <p className="text-xs text-destructive">
                        {errors.authType}
                    </p>
                )}

            </div>

            {values.authType === "USERNAME_PASSWORD" && (

                <div className="grid gap-4 sm:grid-cols-2">

                    <div className="space-y-2">

                        <Label htmlFor="atlas-db-username">
                            Username
                        </Label>

                        <Input
                            id="atlas-db-username"
                            autoComplete="off"
                            disabled={disabled}
                            value={values.username}
                            onChange={event =>
                                setField(
                                    "username",
                                    event.target.value,
                                )
                            }
                        />

                        {errors.username && (
                            <p className="text-xs text-destructive">
                                {errors.username}
                            </p>
                        )}

                    </div>

                    <div className="space-y-2">

                        <Label htmlFor="atlas-db-password">
                            Password
                        </Label>

                        <div className="relative">

                            <Input
                                id="atlas-db-password"
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                autoComplete="new-password"
                                className="pr-10"
                                disabled={disabled}
                                value={values.password}
                                placeholder={
                                    passwordConfigured
                                    && !form.requiresNewCredentials
                                        ? "Password configured"
                                        : "Enter password"
                                }
                                onChange={event =>
                                    setField(
                                        "password",
                                        event.target.value,
                                    )
                                }
                            />

                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="absolute right-0 top-0"
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                                disabled={disabled}
                                onClick={() =>
                                    setShowPassword(value => !value)
                                }
                            >

                                {showPassword ? (
                                    <EyeOff className="size-4" />
                                ) : (
                                    <Eye className="size-4" />
                                )}

                            </Button>

                        </div>

                        {errors.password && (
                            <p className="text-xs text-destructive">
                                {errors.password}
                            </p>
                        )}

                        {passwordConfigured
                            && !form.requiresNewCredentials && (

                            <p className="text-xs text-muted-foreground">
                                Leave blank to retain the saved password.
                            </p>

                        )}

                    </div>

                </div>

            )}

            {values.authType === "URI_EMBEDDED" && (

                <p className="text-sm text-muted-foreground">

                    Database credentials must be included in the
                    connection URI. Special characters in credentials
                    must be percent-encoded.

                </p>

            )}

            {values.authType === "NONE" && (

                <p className="text-sm text-muted-foreground">

                    No database credentials will be supplied.
                    MongoDB Atlas deployments normally require
                    database authentication.

                </p>

            )}

        </section>
    );
}
