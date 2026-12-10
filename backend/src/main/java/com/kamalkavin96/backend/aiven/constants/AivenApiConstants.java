package com.kamalkavin96.backend.aiven.constants;

public final class AivenApiConstants {

    private AivenApiConstants() {
    }

    public static final String AUTH_PREFIX = "aivenv1 ";

    public static final String ACCOUNT = "/account";

    public static final String ACCOUNT_DETAILS = "/account/{accountId}";

    // deprecated constant
    // public static final String ACCOUNT_PROJECTS =
    // "/account/{accountId}/projects";

    public static final String ACCOUNT_AUTHENTICATION = "/account/{accountId}/authentication";

    public static final String ACCOUNT_AUTHENTICATION_DETAILS = "/account/{accountId}/authentication/{methodId}";

    // Organization APIs

    public static final String ORGANIZATIONS = "/organizations";

    public static final String ORGANIZATION_DETAILS = "/organization/{organizationId}";

    public static final String ORGANIZATION_PROJECTS = "/organization/{organizationId}/projects";

    public static final String ORGANIZATION_PROJECT_DETAILS = "/organization/{organizationId}/project/{projectId}";

    // Service Management
    public static final String SERVICES = "/project/{projectId}/service";

    public static final String SERVICE_DETAILS = "/project/{projectId}/service/{serviceName}";

    // PostgreSQL database management

    public static final String POSTGRES_DATABASES = "/project/{projectId}/service/{serviceName}/db";

    public static final String POSTGRES_DATABASE_DETAILS = POSTGRES_DATABASES + "/{databaseName}";

    // PostgreSQL user management

    public static final String POSTGRES_USERS = "/project/{projectId}/service/{serviceName}/user";

    public static final String POSTGRES_USER_DETAILS = POSTGRES_USERS + "/{username}";

    // PostgreSQL connection pool management

    public static final String POSTGRES_CONNECTION_POOLS = "/project/{projectId}/service/{serviceName}/connection_pool";

    public static final String POSTGRES_CONNECTION_POOL_DETAILS = POSTGRES_CONNECTION_POOLS + "/{poolName}";

    // Service configuration schema

    public static final String SERVICE_TYPE_DETAILS = "/project/{projectId}/service-types/{serviceType}";

    // Service monitoring and metrics

    public static final String SERVICE_METRICS = "/project/{projectId}/service/{serviceName}/metrics";

    // Project CA certificate

    public static final String PROJECT_CA_CERTIFICATE = "/project/{projectId}/kms/ca";

    // Apache Kafka Topics

    public static final String KAFKA_TOPICS = "/project/{projectId}/service/{serviceName}/topic";

    public static final String KAFKA_TOPIC_DETAILS = KAFKA_TOPICS + "/{topicName}";

    // Apache Kafka Users

    public static final String KAFKA_USERS = "/project/{projectId}/service/{serviceName}/user";

    public static final String KAFKA_USER_DETAILS = KAFKA_USERS + "/{username}";

    // Apache Kafka ACLs

    public static final String KAFKA_ACLS = "/project/{projectId}/service/{serviceName}/acl";

    public static final String KAFKA_ACL_DETAILS = KAFKA_ACLS + "/{aclId}";

    // Apache Kafka Native ACLs

    public static final String KAFKA_NATIVE_ACLS = SERVICE_DETAILS + "/kafka/acl";

    public static final String KAFKA_NATIVE_ACL_DETAILS = KAFKA_NATIVE_ACLS + "/{aclId}";
}