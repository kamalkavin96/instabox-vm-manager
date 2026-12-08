package com.kamalkavin96.backend.jobengine.dto.response;

import lombok.Builder;

import java.time.Instant;
import java.util.List;

@Builder
public record JobQueueResponse(

        List<JobQueueItemResponse> content,

        int page,

        int size,

        int numberOfElements,

        long totalElements,

        int totalPages,

        boolean first,

        boolean last,

        boolean hasNext,

        boolean hasPrevious,

        Instant generatedAt

) {
}