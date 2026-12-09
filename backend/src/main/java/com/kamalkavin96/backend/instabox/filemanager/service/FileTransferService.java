package com.kamalkavin96.backend.instabox.filemanager.service;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.filemanager.dto.response.FileTransferResponse;
import com.kamalkavin96.backend.instabox.filemanager.dto.response.FileTransferResponse.TransferItem;

import com.kamalkavin96.backend.instabox.filemanager.properties.FileManagerProperties;
import com.kamalkavin96.backend.instabox.filemanager.utils.RemotePathUtils;

import net.schmizz.sshj.sftp.FileMode;
import net.schmizz.sshj.sftp.OpenMode;
import net.schmizz.sshj.sftp.SFTPClient;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class FileTransferService {

    private static final int BUFFER_SIZE = 64 * 1024;

    private static final int MAX_UPLOAD_FILES = 100;

    private final FileManagerService fileManager;

    private final FileManagerProperties properties;

    public record DownloadInfo(

            String name,

            String path,

            long size

    ) {
    }

    // =========================================================
    // MULTIPLE FILE UPLOAD
    // =========================================================

    public FileTransferResponse upload(
            String machineId,
            String requestedPath,
            List<MultipartFile> files) {

        validateUpload(files);

        return fileManager.execute(machineId, client -> {

            String directory =
                    fileManager.resolveExistingPath(
                            client,
                            requestedPath
                    );

            fileManager.requireDirectory(
                    client,
                    directory
            );

            List<TransferItem> results =
                    new ArrayList<>();

            for (MultipartFile file : files) {

                String name = file.getOriginalFilename();

                String target = null;

                try {

                    RemotePathUtils.validateName(name);

                    target = RemotePathUtils.join(
                            directory,
                            name
                    );

                    fileManager.requireNotExists(
                            client,
                            target
                    );

                    long transferred = uploadFile(
                            client,
                            target,
                            file
                    );

                    results.add(
                            new TransferItem(
                                    name,
                                    target,
                                    transferred,
                                    true,
                                    "Uploaded successfully"
                            )
                    );

                } catch (Exception exception) {

                    String message =
                            exception instanceof
                                    ResponseStatusException response

                                    ? response.getReason()

                                    : "File upload failed";

                    results.add(
                            new TransferItem(
                                    name,
                                    target,
                                    file.getSize(),
                                    false,
                                    message
                            )
                    );
                }
            }

            return FileTransferResponse.of(results);
        });
    }

    // =========================================================
    // STREAM UPLOAD
    // =========================================================

    private long uploadFile(
            SFTPClient client,
            String target,
            MultipartFile file) throws IOException {

        boolean created = false;

        long offset = 0;

        long maxSize =
                properties.getMaxUploadSize().toBytes();

        try (InputStream input = file.getInputStream()) {

            try (var remote = client.open(
                    target,
                    EnumSet.of(
                            OpenMode.WRITE,
                            OpenMode.CREAT,
                            OpenMode.EXCL
                    ))) {

                created = true;

                byte[] buffer = new byte[BUFFER_SIZE];

                int read;

                while ((read = input.read(buffer)) != -1) {

                    if (read == 0) {

                        continue;
                    }

                    if (offset + read > maxSize) {

                        throw new ResponseStatusException(
                                HttpStatus.PAYLOAD_TOO_LARGE,
                                "Maximum upload size exceeded"
                        );
                    }

                    remote.write(
                            offset,
                            buffer,
                            0,
                            read
                    );

                    offset += read;
                }
            }

            return offset;

        } catch (IOException | RuntimeException exception) {

            if (created) {

                removePartialFile(client, target);
            }

            throw exception;
        }
    }

    // =========================================================
    // DOWNLOAD METADATA
    // =========================================================

    public DownloadInfo getDownloadInfo(
            String machineId,
            String requestedPath) {

        return fileManager.execute(machineId, client -> {

            String path =
                    fileManager.resolveExistingPath(
                            client,
                            requestedPath
                    );

            var attributes = client.stat(path);

            requireRegularFile(attributes.getType());

            return new DownloadInfo(
                    RemotePathUtils.name(path),
                    path,
                    attributes.getSize()
            );
        });
    }

    // =========================================================
    // STREAM DOWNLOAD
    // =========================================================

    public void download(
            String machineId,
            String requestedPath,
            OutputStream output) {

        fileManager.execute(machineId, client -> {

            String path =
                    fileManager.resolveExistingPath(
                            client,
                            requestedPath
                    );

            requireRegularFile(
                    client.stat(path).getType()
            );

            try (var remote = client.open(
                    path,
                    EnumSet.of(OpenMode.READ))) {

                byte[] buffer = new byte[BUFFER_SIZE];

                long offset = 0;

                int read;

                while ((read = remote.read(
                        offset,
                        buffer,
                        0,
                        buffer.length)) > 0) {

                    output.write(
                            buffer,
                            0,
                            read
                    );

                    offset += read;
                }

                output.flush();
            }

            return null;
        });
    }

    // =========================================================
    // VALIDATE UPLOAD
    // =========================================================

    private void validateUpload(
            List<MultipartFile> files) {

        if (files == null || files.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least one file is required"
            );
        }

        if (files.size() > MAX_UPLOAD_FILES) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Maximum number of upload files exceeded"
            );
        }

        long maxSize =
                properties.getMaxUploadSize().toBytes();

        long total = 0;

        for (MultipartFile file : files) {

            if (file.getSize() > maxSize - total) {

                throw new ResponseStatusException(
                        HttpStatus.PAYLOAD_TOO_LARGE,
                        "Maximum upload request size exceeded"
                );
            }

            total += file.getSize();
        }
    }

    private void requireRegularFile(FileMode.Type type) {

        if (type != FileMode.Type.REGULAR) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only regular files can be downloaded"
            );
        }
    }

    private void removePartialFile(
            SFTPClient client,
            String path) {

        try {

            client.rm(path);

        } catch (IOException exception) {

            log.warn("Unable to remove partial upload");
        }
    }
}