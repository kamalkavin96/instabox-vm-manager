package com.kamalkavin96.backend.instabox.filemanager.service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.filemanager.dto.request.*;

import com.kamalkavin96.backend.instabox.filemanager.dto.response.BulkFileOperationResponse;
import com.kamalkavin96.backend.instabox.filemanager.dto.response.BulkFileOperationResponse.ItemResult;
import com.kamalkavin96.backend.instabox.filemanager.dto.response.FileOperationResponse;

import com.kamalkavin96.backend.instabox.filemanager.enums.FileConflictPolicy;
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
public class FileOperationService {

    private static final int BUFFER_SIZE = 64 * 1024;

    private final FileManagerService fileManager;

    private final FileManagerProperties properties;

    // =========================================================
    // DELETE FILES AND DIRECTORIES
    // =========================================================

    public BulkFileOperationResponse delete(
            String machineId,
            DeleteFilesRequest request) {

        return fileManager.execute(machineId, client -> {

            List<ItemResult> results = new ArrayList<>();

            OperationBudget budget = new OperationBudget();

            for (String requestedPath : request.paths()) {

                try {

                    String path = fileManager.resolveEntryPath(
                            client,
                            requestedPath
                    );

                    RemotePathUtils.requireNotRoot(
                            fileManager.resolveRoot(client),
                            path
                    );

                    deleteEntry(
                            client,
                            path,
                            request.recursive(),
                            budget,
                            0
                    );

                    results.add(
                            ItemResult.success(path, null)
                    );

                } catch (Exception exception) {

                    results.add(
                            ItemResult.failed(
                                    requestedPath,
                                    null,
                                    errorMessage(exception)
                            )
                    );
                }
            }

            return BulkFileOperationResponse.of(
                    "DELETE",
                    results
            );
        });
    }

    // =========================================================
    // RECURSIVE DELETE
    // =========================================================

    private void deleteEntry(
            SFTPClient client,
            String path,
            boolean recursive,
            OperationBudget budget,
            int depth) throws IOException {

        budget.check(depth);

        var attributes = client.lstat(path);

        if (attributes.getType() != FileMode.Type.DIRECTORY) {

            // Removes symbolic links themselves, not their targets.

            client.rm(path);

            return;
        }

        if (!recursive) {

            client.rmdir(path);

            return;
        }

        for (var child : client.ls(path)) {

            if (isSpecialEntry(child.getName())) {

                continue;
            }

            String childPath = RemotePathUtils.join(
                    path,
                    child.getName()
            );

            deleteEntry(
                    client,
                    childPath,
                    true,
                    budget,
                    depth + 1
            );
        }

        client.rmdir(path);
    }

    // =========================================================
    // COPY FILES AND DIRECTORIES
    // =========================================================

    public BulkFileOperationResponse copy(
            String machineId,
            CopyFilesRequest request) {

        return transfer(
                machineId,
                request.paths(),
                request.destination(),
                request.conflictPolicy(),
                false
        );
    }

    // =========================================================
    // MOVE FILES AND DIRECTORIES
    // =========================================================

    public BulkFileOperationResponse move(
            String machineId,
            MoveFilesRequest request) {

        return transfer(
                machineId,
                request.paths(),
                request.destination(),
                request.conflictPolicy(),
                true
        );
    }

    // =========================================================
    // COMMON COPY AND MOVE
    // =========================================================

    private BulkFileOperationResponse transfer(
            String machineId,
            List<String> paths,
            String requestedDestination,
            FileConflictPolicy conflictPolicy,
            boolean move) {

        return fileManager.execute(machineId, client -> {

            String destination =
                    fileManager.resolveExistingPath(
                            client,
                            requestedDestination
                    );

            fileManager.requireDirectory(
                    client,
                    destination
            );

            String root = fileManager.resolveRoot(client);

            List<ItemResult> results = new ArrayList<>();

            OperationBudget budget = new OperationBudget();

            for (String requestedPath : paths) {

                String target = null;

                try {

                    String source =
                            fileManager.resolveEntryPath(
                                    client,
                                    requestedPath
                            );

                    RemotePathUtils.requireNotRoot(
                            root,
                            source
                    );

                    target = RemotePathUtils.join(
                            destination,
                            RemotePathUtils.name(source)
                    );

                    validateTransfer(source, target);

                    if (fileManager.exists(client, target)) {

                        if (conflictPolicy
                                == FileConflictPolicy.SKIP) {

                            results.add(
                                    ItemResult.skipped(
                                            source,
                                            target,
                                            "Destination already exists"
                                    )
                            );

                            continue;
                        }

                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "Destination already exists"
                        );
                    }

                    if (move) {

                        client.rename(source, target);

                    } else {

                        copyEntry(
                                client,
                                source,
                                target,
                                budget,
                                0
                        );
                    }

                    results.add(
                            ItemResult.success(
                                    source,
                                    target
                            )
                    );

                } catch (Exception exception) {

                    results.add(
                            ItemResult.failed(
                                    requestedPath,
                                    target,
                                    errorMessage(exception)
                            )
                    );
                }
            }

            return BulkFileOperationResponse.of(
                    move ? "MOVE" : "COPY",
                    results
            );
        });
    }

    // =========================================================
    // DUPLICATE
    // =========================================================

    public FileOperationResponse duplicate(
            String machineId,
            DuplicateFileRequest request) {

        return fileManager.execute(machineId, client -> {

            String source =
                    fileManager.resolveEntryPath(
                            client,
                            request.path()
                    );

            RemotePathUtils.requireNotRoot(
                    fileManager.resolveRoot(client),
                    source
            );

            String target = RemotePathUtils.join(
                    RemotePathUtils.parent(source),
                    request.newName()
            );

            validateTransfer(source, target);

            fileManager.requireNotExists(
                    client,
                    target
            );

            copyEntry(
                    client,
                    source,
                    target,
                    new OperationBudget(),
                    0
            );

            return FileOperationResponse.success(
                    "DUPLICATE",
                    target,
                    "Resource duplicated successfully"
            );
        });
    }

    // =========================================================
    // RECURSIVE COPY
    // =========================================================

    private void copyEntry(
            SFTPClient client,
            String source,
            String target,
            OperationBudget budget,
            int depth) throws IOException {

        budget.check(depth);

        var attributes = client.lstat(source);

        switch (attributes.getType()) {

            case DIRECTORY -> {

                client.mkdir(target);

                for (var child : client.ls(source)) {

                    if (isSpecialEntry(child.getName())) {

                        continue;
                    }

                    copyEntry(

                            client,

                            RemotePathUtils.join(
                                    source,
                                    child.getName()
                            ),

                            RemotePathUtils.join(
                                    target,
                                    child.getName()
                            ),

                            budget,

                            depth + 1
                    );
                }

                client.chmod(
                        target,
                        attributes.getMode().getMask() & 0777
                );
            }

            case REGULAR -> {

                copyRegularFile(
                        client,
                        source,
                        target
                );

                client.chmod(
                        target,
                        attributes.getMode().getMask() & 0777
                );
            }

            case SYMLINK ->

                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Copying symbolic links is not supported"
                    );

            default ->

                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Unsupported remote file type"
                    );
        }
    }

    // =========================================================
    // BUFFERED FILE COPY
    // =========================================================

    private void copyRegularFile(
            SFTPClient client,
            String source,
            String target) throws IOException {

        boolean created = false;

        try (var input = client.open(
                source,
                EnumSet.of(OpenMode.READ))) {

            try (var output = client.open(
                    target,
                    EnumSet.of(
                            OpenMode.WRITE,
                            OpenMode.CREAT,
                            OpenMode.EXCL
                    ))) {

                created = true;

                byte[] buffer = new byte[BUFFER_SIZE];

                long offset = 0;

                int read;

                while ((read = input.read(
                        offset,
                        buffer,
                        0,
                        buffer.length)) > 0) {

                    output.write(
                            offset,
                            buffer,
                            0,
                            read
                    );

                    offset += read;
                }
            }

        } catch (IOException exception) {

            if (created) {

                removePartialFile(client, target);
            }

            throw exception;
        }
    }

    // =========================================================
    // CHANGE PERMISSIONS
    // =========================================================

    public BulkFileOperationResponse changePermissions(
            String machineId,
            FilePermissionRequest request) {

        int mode = Integer.parseInt(
                request.permissions(),
                8
        );

        return fileManager.execute(machineId, client -> {

            List<ItemResult> results = new ArrayList<>();

            for (String requestedPath : request.paths()) {

                try {

                    String path =
                            fileManager.resolveEntryPath(
                                    client,
                                    requestedPath
                            );

                    RemotePathUtils.requireNotRoot(
                            fileManager.resolveRoot(client),
                            path
                    );

                    if (client.lstat(path).getType()
                            == FileMode.Type.SYMLINK) {

                        throw new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Cannot change symbolic link permissions"
                        );
                    }

                    client.chmod(path, mode);

                    results.add(
                            ItemResult.success(path, path)
                    );

                } catch (Exception exception) {

                    results.add(
                            ItemResult.failed(
                                    requestedPath,
                                    null,
                                    errorMessage(exception)
                            )
                    );
                }
            }

            return BulkFileOperationResponse.of(
                    "CHMOD",
                    results
            );
        });
    }

    // =========================================================
    // VALIDATION
    // =========================================================

    private void validateTransfer(
            String source,
            String target) {

        if (source.equals(target)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Source and destination are identical"
            );
        }

        if (target.startsWith(source + "/")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot transfer a directory into itself"
            );
        }
    }

    private boolean isSpecialEntry(String name) {

        return ".".equals(name)
                || "..".equals(name);
    }

    private void removePartialFile(
            SFTPClient client,
            String path) {

        try {

            client.rm(path);

        } catch (IOException exception) {

            log.warn("Unable to remove partial remote file");
        }
    }

    private String errorMessage(Exception exception) {

        if (exception instanceof ResponseStatusException response) {

            return response.getReason();
        }

        if (exception instanceof
                net.schmizz.sshj.sftp.SFTPException sftpException) {

            return switch (sftpException.getStatusCode()) {

                case PERMISSION_DENIED -> "Permission denied";

                case NO_SUCH_FILE -> "File or directory not found";

                case OP_UNSUPPORTED -> "Operation not supported";

                default -> "Remote filesystem operation failed";
            };
        }

        return "Remote file operation failed";
    }

    // =========================================================
    // RECURSIVE OPERATION LIMITS
    // =========================================================

    private final class OperationBudget {

        private int entries;

        void check(int depth) {

            if (depth > properties.getMaxRecursiveDepth()) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Maximum directory depth exceeded"
                );
            }

            if (++entries > properties.getMaxRecursiveEntries()) {

                throw new ResponseStatusException(
                        HttpStatus.PAYLOAD_TOO_LARGE,
                        "Maximum recursive entry limit exceeded"
                );
            }
        }
    }
}