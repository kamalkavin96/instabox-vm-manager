package com.kamalkavin96.backend.aiven.util;

import com.kamalkavin96.backend.aiven.constant.AivenServiceType;

import com.kamalkavin96.backend.aiven.dto.client.response
        .AivenServiceListResponse.ServiceDetails;

public final class AivenServiceVersionUtils {

    private AivenServiceVersionUtils() {
    }

    public static String resolve(ServiceDetails service) {

        if (service == null) {
            return null;
        }

        String serviceType = AivenServiceType.normalize(
                service.getServiceType()
        );

        String versionKey = switch (serviceType) {

            case AivenServiceType.POSTGRESQL ->
                    "pg_version";

            case AivenServiceType.MYSQL ->
                    "mysql_version";

            case AivenServiceType.KAFKA ->
                    "kafka_version";

            case AivenServiceType.OPENSEARCH ->
                    "opensearch_version";

            case AivenServiceType.VALKEY,
                 AivenServiceType.REDIS ->
                    "valkey_version";

            default -> null;
        };

        if (versionKey == null) {
            return null;
        }

        String version = AivenJsonUtils.text(
                service.getMetadata(),
                versionKey
        );

        if (version == null) {

            version = AivenJsonUtils.text(
                    service.getUserConfig(),
                    versionKey
            );
        }

        if (version == null
                && AivenServiceType.isValkey(serviceType)) {

            version = AivenJsonUtils.text(
                    service.getMetadata(),
                    "redis_version"
            );

            if (version == null) {

                version = AivenJsonUtils.text(
                        service.getUserConfig(),
                        "redis_version"
                );
            }
        }

        return version;
    }
}