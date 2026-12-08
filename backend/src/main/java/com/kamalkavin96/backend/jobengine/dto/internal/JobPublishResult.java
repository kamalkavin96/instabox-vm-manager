package com.kamalkavin96.backend.jobengine.dto.internal;

import lombok.Builder;

@Builder
public record JobPublishResult(

        String topic,
        Integer partition,
        Long offset,
        Long timestamp

) {
}