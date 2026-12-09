package com.kamalkavin96.backend.instabox.filemanager.dto.response;

import java.time.Instant;
import java.util.List;

public record FileTransferResponse(

        int total,

        long succeeded,

        long failed,

        long transferredBytes,

        List<TransferItem> files,

        Instant completedAt

) {

    public record TransferItem(

            String name,

            String path,

            long size,

            boolean success,

            String message

    ) {
    }

    public static FileTransferResponse of(
            List<TransferItem> files) {

        long succeeded = files.stream()

                .filter(TransferItem::success)

                .count();

        long transferredBytes = files.stream()

                .filter(TransferItem::success)

                .mapToLong(TransferItem::size)

                .sum();

        return new FileTransferResponse(

                files.size(),

                succeeded,

                files.size() - succeeded,

                transferredBytes,

                List.copyOf(files),

                Instant.now()
        );
    }
}