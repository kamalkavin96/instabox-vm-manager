import type {
    AivenPostgresScope,
    AivenPostgresLiveScope,
} from "../types/aivenPostgres.types";


const ROOT = "aiven";

const encode = (value: string) =>
    encodeURIComponent(value);


function local(scope: AivenPostgresScope): string {

    return `${ROOT}/services/${scope.serviceId}/postgresql`;
}


function live(scope: AivenPostgresLiveScope): string {

    return `${ROOT}/credentials/${scope.credentialId}/services/${scope.serviceId}/postgresql`;
}


export const aivenPostgresPaths = {

    databases: {

        list: (scope: AivenPostgresScope) =>
            `${local(scope)}/databases`,

        sync: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/databases/sync`,

        create: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/databases`,

        delete: (
            scope: AivenPostgresLiveScope,
            databaseName: string,
        ) =>
            `${live(scope)}/databases/${encode(databaseName)}`,

    },


    users: {

        list: (scope: AivenPostgresScope) =>
            `${local(scope)}/users`,

        sync: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/users/sync`,

        create: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/users`,

        resetPassword: (
            scope: AivenPostgresLiveScope,
            username: string,
        ) =>
            `${live(scope)}/users/${encode(username)}/password`,

        delete: (
            scope: AivenPostgresLiveScope,
            username: string,
        ) =>
            `${live(scope)}/users/${encode(username)}`,

    },


    pools: {

        list: (scope: AivenPostgresScope) =>
            `${local(scope)}/connection-pools`,

        details: (
            scope: AivenPostgresScope,
            poolName: string,
        ) =>
            `${local(scope)}/connection-pools/${encode(poolName)}`,

        sync: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/connection-pools/sync`,

        create: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/connection-pools`,

        update: (
            scope: AivenPostgresLiveScope,
            poolName: string,
        ) =>
            `${live(scope)}/connection-pools/${encode(poolName)}`,

        delete: (
            scope: AivenPostgresLiveScope,
            poolName: string,
        ) =>
            `${live(scope)}/connection-pools/${encode(poolName)}`,

    },


    configuration: {

        details: (scope: AivenPostgresScope) =>
            `${local(scope)}/configuration`,

        sync: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/configuration/sync`,

        syncSchema: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/configuration/schema/sync`,

        validate: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/configuration/validate`,

        update: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/configuration`,

    },


    metrics: {

        details: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/metrics`,

    },


    connection: {

        details: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/connection`,

        configurations: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/connection/configurations`,

        caCertificate: (scope: AivenPostgresLiveScope) =>
            `${live(scope)}/connection/ca-certificate`,

    },

} as const;