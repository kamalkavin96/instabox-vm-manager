package com.kamalkavin96.backend.aiven.dto.api.postgresql.response;

import java.util.Map;

public record AivenPostgresConnectionConfigResponse(

        Long serviceId,

        String serviceName,

        String springBootYaml,

        String springBootProperties,

        String python,

        String nodeJs,

        String psql,

        String environmentVariables,

        Map<String, Object> pgAdmin,

        Map<String, Object> dbeaver

) {
}