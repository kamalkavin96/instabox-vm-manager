package com.kamalkavin96.backend.huggingface.dto.response.space;

import java.time.OffsetDateTime;
import java.util.List;

public record HuggingFaceSpaceResponse(

        Long id,
        String accountId,
        String spaceId,
        String spaceName,
        String author,
        String title,
        String emoji,
        String description,
        String sdk,
        String sdkVersion,
        Boolean privateSpace,
        String visibility,
        Boolean disabled,
        String stage,
        String currentHardware,
        String requestedHardware,
        Integer sleepTime,
        String storage,
        Long usedStorage,
        Integer currentReplicas,
        Integer requestedReplicas,
        String host,
        String repositoryUrl,
        Long likes,
        List<String> tags,
        OffsetDateTime spaceCreatedAt,
        OffsetDateTime spaceUpdatedAt,
        OffsetDateTime syncedAt,
        String subdomain,
        String managerAlias,
        String managerDescription
    ) {}
