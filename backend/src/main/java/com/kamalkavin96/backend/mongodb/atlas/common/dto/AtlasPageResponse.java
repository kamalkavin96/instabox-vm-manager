package com.kamalkavin96.backend.mongodb.atlas.common.dto;

import org.springframework.data.domain.Page;

import java.util.List;
import java.util.function.Function;

public record AtlasPageResponse<T>(

        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last,
        boolean hasNext,
        boolean hasPrevious
    ) {
        public static <T> AtlasPageResponse<T> from(Page<T> page) {
            return new AtlasPageResponse<>(
                    page.getContent(),
                    page.getNumber(),
                    page.getSize(),
                    page.getTotalElements(),
                    page.getTotalPages(),
                    page.isFirst(),
                    page.isLast(),
                    page.hasNext(),
                    page.hasPrevious());
        }

        public static <E, T> AtlasPageResponse<T> from(Page<E> page, Function<E, T> mapper) {
            return from(page.map(mapper));
        }
}
