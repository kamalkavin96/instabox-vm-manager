package com.kamalkavin96.backend.instabox.filemanager.dto.response;

import java.time.Instant;
import java.util.List;

public record BulkFileOperationResponse(

        String operation,

        int total,

        long succeeded,

        long failed,

        long skipped,

        List<ItemResult> results,

        Instant completedAt

) {

    public record ItemResult(

            String source,

            String destination,

            String status,

            String message

    ) {

        public static ItemResult success(
                String source,
                String destination) {

            return new ItemResult(
                    source,
                    destination,
                    "SUCCESS",
                    "Operation completed"
            );
        }

        public static ItemResult failed(
                String source,
                String destination,
                String message) {

            return new ItemResult(
                    source,
                    destination,
                    "FAILED",
                    message
            );
        }

        public static ItemResult skipped(
                String source,
                String destination,
                String message) {

            return new ItemResult(
                    source,
                    destination,
                    "SKIPPED",
                    message
            );
        }
    }

    public static BulkFileOperationResponse of(
            String operation,
            List<ItemResult> results) {

        return new BulkFileOperationResponse(

                operation,

                results.size(),

                count(results, "SUCCESS"),

                count(results, "FAILED"),

                count(results, "SKIPPED"),

                List.copyOf(results),

                Instant.now()
        );
    }

    private static long count(
            List<ItemResult> results,
            String status) {

        return results.stream()

                .filter(result ->
                        status.equals(result.status()))

                .count();
    }
}