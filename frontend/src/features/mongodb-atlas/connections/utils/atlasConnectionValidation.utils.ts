import type {
    AtlasConnectionType,
} from "../../common/types/atlas.enums";

import type {
    AtlasConnectionResponse,
    AtlasConnectionCreateRequest,
    AtlasConnectionUpdateRequest,
    AtlasSupportedDatabaseAuthType,
} from "../types/atlasConnection.types";

export interface ConnectionFormValues {
    connectionName: string;
    description: string;
    connectionType: AtlasConnectionType;
    authType: AtlasSupportedDatabaseAuthType;
    connectionString: string;
    username: string;
    password: string;
    host: string;
    port: string;
    databaseName: string;
    authDatabase: string;
    replicaSet: string;
    tlsEnabled: boolean;
    defaultConnection: boolean;
}

export type ConnectionFormErrors = Partial<
    Record<keyof ConnectionFormValues, string>
>;

export function isSupportedAuthType(
    value: string,
): value is AtlasSupportedDatabaseAuthType {

    return [
        "NONE",
        "USERNAME_PASSWORD",
        "URI_EMBEDDED",
    ].includes(value);
}

export function createConnectionFormValues(
    connection?: AtlasConnectionResponse,
): ConnectionFormValues {

    return {
        connectionName: connection?.connectionName ?? "",
        description: connection?.description ?? "",
        connectionType: connection?.connectionType ?? "ATLAS_SRV",

        authType:
            connection && isSupportedAuthType(connection.authType)
                ? connection.authType
                : "USERNAME_PASSWORD",

        connectionString: "",
        username: connection?.username ?? "",
        password: "",
        host: connection?.host ?? "",
        port: String(connection?.port ?? 27017),
        databaseName: connection?.databaseName ?? "",
        authDatabase: connection?.authDatabase ?? "",
        replicaSet: connection?.replicaSet ?? "",
        tlsEnabled: connection?.tlsEnabled ?? true,
        defaultConnection: connection?.defaultConnection ?? false,
    };
}

export function destinationChanged(
    values: ConnectionFormValues,
    existing?: AtlasConnectionResponse,
): boolean {

    if (!existing) {
        return true;
    }

    return (
        values.connectionType !== existing.connectionType
        || values.authType !== existing.authType
        || values.connectionString.trim() !== ""
        || values.username.trim() !== (existing.username ?? "")
        || values.authDatabase.trim() !== (existing.authDatabase ?? "")
        || values.databaseName.trim() !== (existing.databaseName ?? "")
        || values.replicaSet.trim() !== (existing.replicaSet ?? "")
        || values.tlsEnabled !== existing.tlsEnabled
        || (
            values.connectionType === "HOST_PORT"
            && (
                values.host.trim() !== (existing.host ?? "")
                || Number(values.port) !== existing.port
            )
        )
    );
}

export function validateConnectionForm(
    values: ConnectionFormValues,
    existing?: AtlasConnectionResponse,
    hasDiscoveredSrv = false,
): ConnectionFormErrors {

    const errors: ConnectionFormErrors = {};

    const uri = values.connectionString.trim();

    const changed = destinationChanged(values, existing);

    const canReuseUri =
        Boolean(existing?.connectionStringConfigured)
        && !changed;

    const canReusePassword =
        Boolean(existing?.passwordConfigured)
        && !changed;

    if (!values.connectionName.trim()) {
        errors.connectionName = "Connection name is required.";
    }

    if (values.connectionName.trim().length > 100) {
        errors.connectionName = "Maximum 100 characters.";
    }

    if (values.description.length > 500) {
        errors.description = "Maximum 500 characters.";
    }

    if (!values.tlsEnabled) {
        errors.tlsEnabled = "TLS must remain enabled.";
    }

    if (values.connectionType === "HOST_PORT") {

        if (!values.host.trim()) {

            errors.host = "Hostname is required.";

        } else if (
            !/^[a-zA-Z0-9.-]+$/.test(values.host.trim())
        ) {

            errors.host = "Enter a valid DNS hostname.";

        }

        const port = Number(values.port);

        if (
            !/^\d+$/.test(values.port)
            || !Number.isInteger(port)
            || port < 1
            || port > 65535
        ) {
            errors.port = "Enter a valid port.";
        }

        if (values.authType === "URI_EMBEDDED") {

            errors.authType =
                "Embedded URI authentication requires a URI.";

        }

    } else {

        const requiresUri =
            values.connectionType === "CUSTOM_URI"
            || values.authType === "URI_EMBEDDED"
            || (
                values.connectionType === "ATLAS_SRV"
                && !hasDiscoveredSrv
            );

        if (requiresUri && !uri && !canReuseUri) {

            errors.connectionString =
                "Connection URI is required.";

        }

        if (uri) {

            const validScheme =
                values.connectionType === "ATLAS_SRV"
                    ? uri.startsWith("mongodb+srv://")
                    : /^mongodb(?:\+srv)?:\/\//.test(uri);

            if (!validScheme || /\s/.test(uri)) {

                errors.connectionString =
                    "Enter a valid MongoDB connection URI.";

            } else {

                const authority =
                    uri.split("://")[1]?.split(/[/?#]/)[0] ?? "";

                const hasCredentials = authority.includes("@");

                if (!authority) {

                    errors.connectionString =
                        "A connection destination is required.";

                } else if (
                    values.authType === "URI_EMBEDDED"
                    && !hasCredentials
                ) {

                    errors.connectionString =
                        "The URI must contain database credentials.";

                } else if (
                    values.authType !== "URI_EMBEDDED"
                    && hasCredentials
                ) {

                    errors.connectionString =
                        "Remove credentials from the URI or select Embedded URI.";

                }
            }
        }
    }

    if (values.authType === "USERNAME_PASSWORD") {

        if (!values.username.trim()) {

            errors.username = "Username is required.";

        }

        if (!values.password && !canReusePassword) {

            errors.password =
                "Enter the database password.";

        }
    }

    return errors;
}

export function buildCreateConnectionRequest(
    values: ConnectionFormValues,
): AtlasConnectionCreateRequest {

    const request: AtlasConnectionCreateRequest = {
        connectionName: values.connectionName.trim(),
        connectionType: values.connectionType,
        authType: values.authType,
        tlsEnabled: values.tlsEnabled,
        defaultConnection: values.defaultConnection,
    };

    if (values.description.trim()) {
        request.description = values.description.trim();
    }

    if (values.databaseName.trim()) {
        request.databaseName = values.databaseName.trim();
    }

    if (values.replicaSet.trim()) {
        request.replicaSet = values.replicaSet.trim();
    }

    if (values.connectionType === "HOST_PORT") {

        request.host = values.host.trim();
        request.port = Number(values.port);

    } else if (values.connectionString.trim()) {

        request.connectionString =
            values.connectionString.trim();

    }

    if (values.authType === "USERNAME_PASSWORD") {

        request.username = values.username.trim();
        request.password = values.password;

        if (values.authDatabase.trim()) {

            request.authDatabase =
                values.authDatabase.trim();

        }
    }

    return request;
}

export function buildUpdateConnectionRequest(
    values: ConnectionFormValues,
    existing: AtlasConnectionResponse,
): AtlasConnectionUpdateRequest {

    // Metadata-only PATCH deliberately omits all credentials.
    const request: AtlasConnectionUpdateRequest = {
        connectionName: values.connectionName.trim(),
        description: values.description.trim(),
    };

    if (
        values.defaultConnection
        && !existing.defaultConnection
    ) {
        request.defaultConnection = true;
    }

    if (!destinationChanged(values, existing)) {

        if (values.password) {
            request.password = values.password;
        }

        return request;
    }

    // Full replacement when destination/authentication changes.
    const replacement = buildCreateConnectionRequest(values);

    return {
        ...request,
        ...replacement,

        description: values.description.trim(),

        connectionString:
            values.connectionType === "HOST_PORT"
                ? ""
                : values.connectionString.trim(),

        host:
            values.connectionType === "HOST_PORT"
                ? values.host.trim()
                : "",

        username:
            values.authType === "USERNAME_PASSWORD"
                ? values.username.trim()
                : "",

        password:
            values.authType === "USERNAME_PASSWORD"
                ? values.password
                : "",

        databaseName: values.databaseName.trim(),

        authDatabase:
            values.authType === "USERNAME_PASSWORD"
                ? values.authDatabase.trim()
                : "",

        replicaSet: values.replicaSet.trim(),
    };
}
