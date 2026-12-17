package com.kamalkavin96.backend.mongodb.atlas.account.dto;

import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasAccountSyncResult;

public record AtlasCreateAccountResponse(

        boolean success,

        String message,

        AtlasAccountResponse account,

        AtlasAccountSyncResult synchronization

) {
}