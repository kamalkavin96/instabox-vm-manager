package com.kamalkavin96.backend.oracle.dto.response.tenancy;

import java.util.Map;

public record OracleTenancyDetailsDto(

        String tenancyId,

        String name,

        String description,

        String homeRegionKey,

        Map<String, Object> details

) {
}