package com.kamalkavin96.backend.oracle.dto.response.tenancy;

public record OracleRegionResponse(

        String regionName,

        String regionKey,

        String status,

        Boolean homeRegion

) {
}