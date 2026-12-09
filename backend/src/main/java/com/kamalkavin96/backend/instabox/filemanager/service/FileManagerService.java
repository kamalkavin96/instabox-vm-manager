package com.kamalkavin96.backend.instabox.filemanager.service;

import java.io.IOException;
import java.time.Instant;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.filemanager.client.SftpConnectionFactory;

import com.kamalkavin96.backend.instabox.filemanager.dto.request.*;

import com.kamalkavin96.backend.instabox.filemanager.dto.response.*;

import com.kamalkavin96.backend.instabox.filemanager.enums.FileType;

import com.kamalkavin96.backend.instabox.filemanager.properties.FileManagerProperties;

import com.kamalkavin96.backend.instabox.filemanager.utils.RemotePathUtils;

import net.schmizz.sshj.sftp.FileAttributes;
import net.schmizz.sshj.sftp.FileMode;
import net.schmizz.sshj.sftp.OpenMode;
import net.schmizz.sshj.sftp.SFTPClient;
import net.schmizz.sshj.sftp.SFTPException;
import net.schmizz.sshj.sftp.Response;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class FileManagerService {

        private final SftpConnectionFactory connectionFactory;

        private final FileManagerProperties properties;

        // =========================================================
        // CONNECTION STATUS
        // =========================================================

        public FileConnectionResponse getConnection(String machineId) {

                log.info(
                                "Checking SFTP connection: machineId={}",
                                machineId);

                boolean configured = connectionFactory.isConfigured(machineId);

                if (!configured) {

                        log.warn(
                                        "SFTP configuration not found: machineId={}",
                                        machineId);

                        return new FileConnectionResponse(
                                        machineId,
                                        false,
                                        false,
                                        "NOT_CONFIGURED",
                                        null,
                                        "Configure SFTP to access this machine",
                                        Instant.now());
                }

                String stage = "OPEN_CONNECTION";

                try (var session = connectionFactory.open(machineId)) {

                        log.info(
                                        "SFTP session opened successfully: machineId={}",
                                        machineId);

                        stage = "RESOLVE_HOME";

                        String homePath = resolveHome(session.client());

                        log.info(
                                        "SFTP home directory resolved: machineId={}, homePath={}",
                                        machineId,
                                        homePath);

                        stage = "CLOSE_SESSION";

                        return new FileConnectionResponse(
                                        machineId,
                                        true,
                                        true,
                                        "CONNECTED",
                                        homePath,
                                        "SFTP connection established",
                                        Instant.now());

                } catch (IOException | ResponseStatusException exception) {

                        log.error(
                                        "SFTP connection failed: machineId={}, stage={}, exceptionType={}",
                                        machineId,
                                        stage,
                                        exception.getClass().getSimpleName(),
                                        exception);

                        return new FileConnectionResponse(
                                        machineId,
                                        true,
                                        false,
                                        "UNAVAILABLE",
                                        null,
                                        "SFTP connection is unavailable",
                                        Instant.now());
                }
        }
        // =========================================================
        // HOME DIRECTORY
        // =========================================================

        public String getHome(String machineId) {

                return execute(
                                machineId,
                                this::resolveHome);
        }

        // =========================================================
        // LIST DIRECTORY
        // =========================================================

        public DirectoryResponse list(
                        String machineId,
                        String requestedPath) {

                return execute(machineId, client -> {

                        String homePath = resolveHome(client);

                        String path = requestedPath == null
                                        || requestedPath.isBlank()
                                                        ? homePath
                                                        : resolveExistingPath(
                                                                        client,
                                                                        requestedPath);

                        FileAttributes attributes = client.stat(path);

                        if (attributes.getType() != FileMode.Type.DIRECTORY) {

                                throw new ResponseStatusException(
                                                HttpStatus.BAD_REQUEST,
                                                "Requested path is not a directory");
                        }

                        var resources = client.ls(path);

                        if (resources.size() > properties.getMaxDirectoryEntries()) {

                                throw new ResponseStatusException(
                                                HttpStatus.PAYLOAD_TOO_LARGE,
                                                "Directory contains too many entries");
                        }

                        List<FileEntryResponse> entries = resources.stream()

                                        .filter(resource -> !".".equals(resource.getName()))

                                        .filter(resource -> !"..".equals(resource.getName()))

                                        .map(resource -> toEntry(
                                                        resource.getName(),
                                                        RemotePathUtils.join(
                                                                        path,
                                                                        resource.getName()),
                                                        resource.getAttributes()))

                                        .sorted(
                                                        Comparator
                                                                        .comparing(
                                                                                        (FileEntryResponse entry) -> entry
                                                                                                        .type() != FileType.DIRECTORY)
                                                                        .thenComparing(
                                                                                        FileEntryResponse::name,
                                                                                        String.CASE_INSENSITIVE_ORDER))

                                        .toList();

                        long directoryCount = entries.stream()

                                        .filter(entry -> entry.type() == FileType.DIRECTORY)

                                        .count();

                        long fileCount = entries.stream()

                                        .filter(entry -> entry.type() == FileType.FILE)

                                        .count();

                        String root = resolveRoot(client);

                        String parentPath = path.equals(root)
                                        ? root
                                        : RemotePathUtils.parent(path);

                        return new DirectoryResponse(
                                        machineId,
                                        path,
                                        parentPath,
                                        homePath,
                                        entries.size(),
                                        directoryCount,
                                        fileCount,
                                        entries);
                });
        }

        // =========================================================
        // FILE PROPERTIES
        // =========================================================

        public FileEntryResponse getProperties(
                        String machineId,
                        String requestedPath) {

                return execute(machineId, client -> {

                        String path = resolveEntryPath(
                                        client,
                                        requestedPath);

                        FileAttributes attributes = client.lstat(path);

                        return toEntry(
                                        RemotePathUtils.name(path),
                                        path,
                                        attributes);
                });
        }

        // =========================================================
        // CREATE FILE
        // =========================================================

        public FileOperationResponse createFile(
                        String machineId,
                        CreateFileRequest request) {

                return execute(machineId, client -> {

                        String directory = resolveExistingPath(
                                        client,
                                        request.path());

                        requireDirectory(client, directory);

                        String target = RemotePathUtils.join(
                                        directory,
                                        request.name());

                        RemotePathUtils.requireWithinRoot(
                                        resolveRoot(client),
                                        target);

                        requireNotExists(client, target);

                        /*
                         * EXCL prevents an existing file from being
                         * silently overwritten.
                         */

                        try (var remoteFile = client.open(
                                        target,
                                        EnumSet.of(
                                                        OpenMode.WRITE,
                                                        OpenMode.CREAT,
                                                        OpenMode.EXCL))) {

                                // Empty file created successfully.
                        }

                        return FileOperationResponse.success(
                                        "CREATE_FILE",
                                        target,
                                        "File created successfully");
                });
        }

        // =========================================================
        // CREATE DIRECTORY
        // =========================================================

        public FileOperationResponse createDirectory(
                        String machineId,
                        CreateFolderRequest request) {

                return execute(machineId, client -> {

                        String directory = resolveExistingPath(
                                        client,
                                        request.path());

                        requireDirectory(client, directory);

                        String target = RemotePathUtils.join(
                                        directory,
                                        request.name());

                        RemotePathUtils.requireWithinRoot(
                                        resolveRoot(client),
                                        target);

                        requireNotExists(client, target);

                        client.mkdir(target);

                        return FileOperationResponse.success(
                                        "CREATE_DIRECTORY",
                                        target,
                                        "Directory created successfully");
                });
        }

        // =========================================================
        // RENAME FILE OR DIRECTORY
        // =========================================================

        public FileOperationResponse rename(
                        String machineId,
                        RenameFileRequest request) {

                return execute(machineId, client -> {

                        String source = resolveEntryPath(
                                        client,
                                        request.path());

                        String root = resolveRoot(client);

                        RemotePathUtils.requireNotRoot(root, source);

                        // Verify the source entry exists without
                        // following a symbolic link.

                        client.lstat(source);

                        String target = RemotePathUtils.join(
                                        RemotePathUtils.parent(source),
                                        request.newName());

                        RemotePathUtils.requireWithinRoot(
                                        root,
                                        target);

                        if (source.equals(target)) {

                                return FileOperationResponse.success(
                                                "RENAME",
                                                source,
                                                "File name is unchanged");
                        }

                        requireNotExists(client, target);

                        client.rename(source, target);

                        return FileOperationResponse.success(
                                        "RENAME",
                                        target,
                                        "Renamed successfully");
                });
        }

        // =========================================================
        // RESOLVE REMOTE ROOT
        // =========================================================

        public String resolveRoot(
                        SFTPClient client) throws IOException {

                String configuredRoot = RemotePathUtils.normalize(
                                properties.getRootPath());

                return RemotePathUtils.normalize(
                                client.canonicalize(configuredRoot));
        }

        // =========================================================
        // RESOLVE HOME DIRECTORY
        // =========================================================

        public String resolveHome(SFTPClient client) throws IOException {

                log.debug("Resolving SFTP root directory");

                String root = resolveRoot(client);

                log.debug("Resolved SFTP root directory: {}", root);

                log.debug("Resolving SFTP home directory");

                String home = RemotePathUtils.normalize(
                                client.canonicalize("."));

                log.debug("Resolved SFTP home directory: {}", home);

                String resolvedHome = RemotePathUtils.isWithinRoot(root, home)
                                ? home
                                : root;

                log.debug("Final SFTP home directory: {}", resolvedHome);

                return resolvedHome;
        }

        // =========================================================
        // RESOLVE EXISTING PATH
        // =========================================================

        public String resolveExistingPath(
                        SFTPClient client,
                        String requestedPath) throws IOException {

                String normalized = RemotePathUtils.normalize(requestedPath);

                String root = resolveRoot(client);

                RemotePathUtils.requireWithinRoot(
                                root,
                                normalized);

                String canonical = RemotePathUtils.normalize(
                                client.canonicalize(normalized));

                RemotePathUtils.requireWithinRoot(
                                root,
                                canonical);

                return canonical;
        }

        // =========================================================
        // RESOLVE ENTRY WITHOUT FOLLOWING FINAL SYMLINK
        // =========================================================

        public String resolveEntryPath(
                        SFTPClient client,
                        String requestedPath) throws IOException {

                String normalized = RemotePathUtils.normalize(requestedPath);

                String root = resolveRoot(client);

                RemotePathUtils.requireWithinRoot(
                                root,
                                normalized);

                if (normalized.equals(root)) {

                        return root;
                }

                String parent = resolveExistingPath(
                                client,
                                RemotePathUtils.parent(normalized));

                String target = RemotePathUtils.join(
                                parent,
                                RemotePathUtils.name(normalized));

                RemotePathUtils.requireWithinRoot(
                                root,
                                target);

                return target;
        }

        // =========================================================
        // FILE EXISTENCE
        // =========================================================

        public boolean exists(
                        SFTPClient client,
                        String path) throws IOException {

                try {

                        client.lstat(path);

                        return true;

                } catch (SFTPException exception) {

                        if (exception.getStatusCode() == Response.StatusCode.NO_SUCH_FILE) {

                                return false;
                        }

                        throw exception;
                }
        }

        public void requireNotExists(
                        SFTPClient client,
                        String path) throws IOException {

                if (exists(client, path)) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "A file or directory with this name already exists");
                }
        }

        public void requireDirectory(
                        SFTPClient client,
                        String path) throws IOException {

                if (client.stat(path).getType() != FileMode.Type.DIRECTORY) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Path is not a directory");
                }
        }

        // =========================================================
        // MAP SFTP ATTRIBUTES
        // =========================================================

        private FileEntryResponse toEntry(
                        String name,
                        String path,
                        FileAttributes attributes) {

                FileType type = switch (attributes.getType()) {

                        case REGULAR -> FileType.FILE;

                        case DIRECTORY -> FileType.DIRECTORY;

                        case SYMLINK -> FileType.SYMBOLIC_LINK;

                        default -> FileType.OTHER;
                };

                int mode = attributes.getMode().getMask();

                return new FileEntryResponse(

                                name,

                                path,

                                type,

                                attributes.getSize(),

                                type == FileType.FILE
                                                ? RemotePathUtils.extension(name)
                                                : "",

                                Instant.ofEpochSecond(
                                                attributes.getMtime()),

                                Instant.ofEpochSecond(
                                                attributes.getAtime()),

                                String.format(
                                                "%03o",
                                                mode & 07777),

                                permissionText(mode),

                                attributes.getUID(),

                                attributes.getGID(),

                                name.startsWith("."),

                                type == FileType.SYMBOLIC_LINK);
        }

        // =========================================================
        // LINUX PERMISSION FORMAT
        // =========================================================

        private String permissionText(int mode) {

                StringBuilder permissions = new StringBuilder(9);

                int[] shifts = { 6, 3, 0 };

                for (int shift : shifts) {

                        int value = (mode >> shift) & 7;

                        permissions.append(
                                        (value & 4) != 0 ? 'r' : '-');

                        permissions.append(
                                        (value & 2) != 0 ? 'w' : '-');

                        permissions.append(
                                        (value & 1) != 0 ? 'x' : '-');
                }

                if ((mode & 04000) != 0) {

                        permissions.setCharAt(
                                        2,
                                        (mode & 0100) != 0 ? 's' : 'S');
                }

                if ((mode & 02000) != 0) {

                        permissions.setCharAt(
                                        5,
                                        (mode & 0010) != 0 ? 's' : 'S');
                }

                if ((mode & 01000) != 0) {

                        permissions.setCharAt(
                                        8,
                                        (mode & 0001) != 0 ? 't' : 'T');
                }

                return permissions.toString();
        }

        // =========================================================
        // COMMON SFTP EXECUTION
        // =========================================================

        public <T> T execute(
                        String machineId,
                        SftpOperation<T> operation) {

                try (var session = connectionFactory.open(machineId)) {

                        return operation.execute(
                                        session.client());

                } catch (SFTPException exception) {

                        throw mapSftpException(exception);

                } catch (IOException exception) {

                        log.warn(
                                        "SFTP operation failed: machineId={}, error={}",
                                        machineId,
                                        exception.getClass().getSimpleName());

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Remote file operation failed");
                }
        }

        // =========================================================
        // ERROR HANDLING
        // =========================================================

        private ResponseStatusException mapSftpException(
                        SFTPException exception) {

                return switch (exception.getStatusCode()) {

                        case NO_SUCH_FILE ->
                                new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Remote file or directory not found");

                        case PERMISSION_DENIED ->
                                new ResponseStatusException(
                                                HttpStatus.FORBIDDEN,
                                                "Permission denied");

                        case OP_UNSUPPORTED ->
                                new ResponseStatusException(
                                                HttpStatus.NOT_IMPLEMENTED,
                                                "Operation is not supported by the SFTP server");

                        default ->
                                new ResponseStatusException(
                                                HttpStatus.BAD_GATEWAY,
                                                "Remote filesystem operation failed");
                };
        }

        @FunctionalInterface
        public interface SftpOperation<T> {

                T execute(SFTPClient client)
                                throws IOException;
        }
}