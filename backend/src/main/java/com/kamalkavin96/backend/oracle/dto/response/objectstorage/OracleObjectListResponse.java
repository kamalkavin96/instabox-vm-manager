package com.kamalkavin96.backend.oracle.dto.response.objectstorage;

import java.util.List;

public record OracleObjectListResponse(

        List<OracleObjectResponse> objects,
        List<String> prefixes,
        String nextStartWith
    ) {}
