export const AIVEN_API_TAGS = {

    // Core resources

    CREDENTIAL: "AivenCredential",

    ACCOUNT: "AivenAccount",

    ACCOUNT_AUTHENTICATION: "AivenAccountAuthentication",

    ORGANIZATION: "AivenOrganization",

    PROJECT: "AivenProject",

    SERVICE: "AivenService",

    // PostgreSQL resources

    POSTGRES_DATABASE: "AivenPostgresDatabase",

    POSTGRES_USER: "AivenPostgresUser",

    POSTGRES_POOL: "AivenPostgresPool",

    POSTGRES_CONFIG: "AivenPostgresConfig",

    POSTGRES_METRICS: "AivenPostgresMetrics",

    POSTGRES_CONNECTION: "AivenPostgresConnection",

    // Kafka resources

    KAFKA_TOPIC: "AivenKafkaTopic",

    KAFKA_USER: "AivenKafkaUser",

    KAFKA_ACL: "AivenKafkaAcl",

    KAFKA_NATIVE_ACL: "AivenKafkaNativeAcl",

    KAFKA_CONSUMER_GROUP: "AivenKafkaConsumerGroup",

    KAFKA_CONFIG: "AivenKafkaConfig",

    KAFKA_METRICS: "AivenKafkaMetrics",

    KAFKA_CONNECTION: "AivenKafkaConnection",

} as const;


export type AivenApiTagType =
    typeof AIVEN_API_TAGS[keyof typeof AIVEN_API_TAGS];


export const AIVEN_API_TAG_TYPES =
    Object.values(AIVEN_API_TAGS);


// Cache identifier types

type ResourceId = string | number;


type CacheScope = readonly ResourceId[];


// Generate collision-resistant cache identifiers

function createCacheId(
    ...segments: ResourceId[]
): string {

    return segments
        .map((segment) =>
            encodeURIComponent(String(segment))
        )
        .join(":");
}


// Reusable cache tag builders

export const aivenTags = {

    /**
     * Global resource collection.
     */
    list<T extends AivenApiTagType>(type: T) {

        return {
            type,
            id: "LIST",
        };
    },


    /**
     * Individual resource.
     */
    resource<T extends AivenApiTagType>(
        type: T,
        resourceId: ResourceId,
    ) {

        return {
            type,
            id: createCacheId(
                "RESOURCE",
                resourceId,
            ),
        };
    },


    /**
     * Credential-specific resource collection.
     */
    credentialList<T extends AivenApiTagType>(
        type: T,
        credentialId: ResourceId,
    ) {

        return {
            type,
            id: createCacheId(
                "CREDENTIAL",
                credentialId,
                "LIST",
            ),
        };
    },


    /**
     * Credential-specific individual resource.
     */
    credentialResource<T extends AivenApiTagType>(
        type: T,
        credentialId: ResourceId,
        resourceId: ResourceId,
    ) {

        return {
            type,
            id: createCacheId(
                "CREDENTIAL",
                credentialId,
                "RESOURCE",
                resourceId,
            ),
        };
    },


    /**
     * Service-specific resource collection.
     */
    serviceList<T extends AivenApiTagType>(
        type: T,
        credentialId: ResourceId,
        serviceId: ResourceId,
    ) {

        return {
            type,
            id: createCacheId(
                "CREDENTIAL",
                credentialId,
                "SERVICE",
                serviceId,
                "LIST",
            ),
        };
    },


    /**
     * Service-specific individual resource.
     */
    serviceResource<T extends AivenApiTagType>(
        type: T,
        credentialId: ResourceId,
        serviceId: ResourceId,
        resourceId: ResourceId,
    ) {

        return {
            type,
            id: createCacheId(
                "CREDENTIAL",
                credentialId,
                "SERVICE",
                serviceId,
                "RESOURCE",
                resourceId,
            ),
        };
    },


    /**
     * Flexible collection scope for nested resources.
     */
    scopedList<T extends AivenApiTagType>(
        type: T,
        scope: CacheScope,
    ) {

        return {
            type,
            id: createCacheId(
                "SCOPE",
                ...scope,
                "LIST",
            ),
        };
    },


    /**
     * Flexible individual resource scope.
     */
    scopedResource<T extends AivenApiTagType>(
        type: T,
        scope: CacheScope,
        resourceId: ResourceId,
    ) {

        return {
            type,
            id: createCacheId(
                "SCOPE",
                ...scope,
                "RESOURCE",
                resourceId,
            ),
        };
    },

} as const;