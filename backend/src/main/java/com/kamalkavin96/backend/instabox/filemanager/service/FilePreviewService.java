package com.kamalkavin96.backend.instabox.filemanager.service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;

import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

import java.time.Instant;

import java.util.EnumSet;
import java.util.HexFormat;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.filemanager.dto.request.UpdateFileRequest;
import com.kamalkavin96.backend.instabox.filemanager.dto.response.FileContentResponse;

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
public class FilePreviewService {

    private static final int BUFFER_SIZE = 32 * 1024;

    private final FileManagerService fileManager;

    private final FileManagerProperties properties;

    public record PreviewData(

            String name,

            String contentType,

            byte[] content

    ) {
    }

    // =========================================================
    // READ TEXT FILE
    // =========================================================

    public FileContentResponse readText(
            String machineId,
            String requestedPath) {

        return fileManager.execute(machineId, client -> {

            String path =
                    fileManager.resolveExistingPath(
                            client,
                            requestedPath
                    );

            return readContent(client, path);
        });
    }

    // =========================================================
    // READ FILE CONTENT
    // =========================================================

    private FileContentResponse readContent(
            SFTPClient client,
            String path) throws IOException {

        var attributes = client.stat(path);

        requireRegularFile(attributes.getType());

        byte[] bytes = readBytes(
                client,
                path,
                properties.getMaxEditSize().toBytes()
        );

        String content = decodeText(bytes);

        String name = RemotePathUtils.name(path);

        return new FileContentResponse(

                name,

                path,

                content,

                "UTF-8",

                detectLanguage(name),

                bytes.length,

                calculateVersion(bytes),

                Instant.ofEpochSecond(
                        attributes.getMtime()
                ),

                true
        );
    }

    // =========================================================
    // UPDATE TEXT FILE
    // =========================================================

    public FileContentResponse updateText(
            String machineId,
            UpdateFileRequest request) {

        byte[] content = request.content()
                .getBytes(StandardCharsets.UTF_8);

        if (content.length
                > properties.getMaxEditSize().toBytes()) {

            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "File exceeds maximum editor size"
            );
        }

        if (request.content().indexOf('\0') >= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Binary content cannot be saved using the text editor"
            );
        }

        return fileManager.execute(machineId, client -> {

            String path =
                    fileManager.resolveEntryPath(
                            client,
                            request.path()
                    );

            RemotePathUtils.requireNotRoot(
                    fileManager.resolveRoot(client),
                    path
            );

            var attributes = client.lstat(path);

            requireRegularFile(attributes.getType());

            byte[] current = readBytes(
                    client,
                    path,
                    properties.getMaxEditSize().toBytes()
            );

            decodeText(current);

            if (!calculateVersion(current)
                    .equals(request.version())) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "File has changed since it was opened"
                );
            }

            replaceContent(
                    client,
                    path,
                    content,
                    request.version(),
                    attributes.getMode().getMask() & 0777
            );

            return readContent(client, path);
        });
    }

    // =========================================================
    // STAGED FILE REPLACEMENT
    // =========================================================

    private void replaceContent(
            SFTPClient client,
            String path,
            byte[] content,
            String expectedVersion,
            int permissions) throws IOException {

        String parent = RemotePathUtils.parent(path);

        String temporary = RemotePathUtils.join(
                parent,
                ".filemanager-" + UUID.randomUUID() + ".tmp"
        );

        String backup = RemotePathUtils.join(
                parent,
                ".filemanager-" + UUID.randomUUID() + ".bak"
        );

        boolean temporaryCreated = false;

        boolean originalMoved = false;

        boolean replacementCompleted = false;

        try {

            try (var remote = client.open(
                    temporary,
                    EnumSet.of(
                            OpenMode.WRITE,
                            OpenMode.CREAT,
                            OpenMode.EXCL
                    ))) {

                temporaryCreated = true;

                client.chmod(temporary, 0600);

                int offset = 0;

                while (offset < content.length) {

                    int length = Math.min(
                            BUFFER_SIZE,
                            content.length - offset
                    );

                    remote.write(
                            offset,
                            content,
                            offset,
                            length
                    );

                    offset += length;
                }
            }

            // Check again immediately before replacing.

            byte[] latest = readBytes(
                    client,
                    path,
                    properties.getMaxEditSize().toBytes()
            );

            if (!calculateVersion(latest)
                    .equals(expectedVersion)) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "File was modified while saving"
                );
            }

            client.chmod(
                    temporary,
                    permissions
            );

            client.rename(path, backup);

            originalMoved = true;

            client.rename(temporary, path);

            replacementCompleted = true;

            temporaryCreated = false;

        } finally {

            if (originalMoved && !replacementCompleted) {

                try {

                    if (!fileManager.exists(client, path)) {

                        client.rename(backup, path);

                        originalMoved = false;
                    }

                } catch (IOException exception) {

                    log.error(
                            "File replacement recovery failed; backup retained"
                    );
                }
            }

            if (replacementCompleted && originalMoved) {

                removeQuietly(client, backup);
            }

            if (temporaryCreated) {

                removeQuietly(client, temporary);
            }
        }
    }

    // =========================================================
    // IMAGE PREVIEW
    // =========================================================

    public PreviewData preview(
            String machineId,
            String requestedPath) {

        return fileManager.execute(machineId, client -> {

            String path =
                    fileManager.resolveExistingPath(
                            client,
                            requestedPath
                    );

            requireRegularFile(
                    client.stat(path).getType()
            );

            byte[] bytes = readBytes(
                    client,
                    path,
                    properties.getMaxPreviewSize().toBytes()
            );

            String contentType = detectImageType(bytes);

            return new PreviewData(
                    RemotePathUtils.name(path),
                    contentType,
                    bytes
            );
        });
    }

    // =========================================================
    // BOUNDED REMOTE FILE READING
    // =========================================================

    private byte[] readBytes(
            SFTPClient client,
            String path,
            long maxSize) throws IOException {

        var attributes = client.stat(path);

        requireRegularFile(attributes.getType());

        if (attributes.getSize() > maxSize) {

            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "File exceeds maximum allowed size"
            );
        }

        try (

                var remote = client.open(
                        path,
                        EnumSet.of(OpenMode.READ)
                );

                var output = new ByteArrayOutputStream()

        ) {

            byte[] buffer = new byte[BUFFER_SIZE];

            long offset = 0;

            int read;

            while ((read = remote.read(
                    offset,
                    buffer,
                    0,
                    buffer.length)) > 0) {

                if (offset + read > maxSize) {

                    throw new ResponseStatusException(
                            HttpStatus.PAYLOAD_TOO_LARGE,
                            "File exceeds maximum allowed size"
                    );
                }

                output.write(buffer, 0, read);

                offset += read;
            }

            return output.toByteArray();
        }
    }

    // =========================================================
    // UTF-8 VALIDATION
    // =========================================================

    private String decodeText(byte[] bytes) {

        for (byte value : bytes) {

            if (value == 0) {

                throw unsupportedText();
            }
        }

        try {

            return StandardCharsets.UTF_8

                    .newDecoder()

                    .onMalformedInput(
                            CodingErrorAction.REPORT
                    )

                    .onUnmappableCharacter(
                            CodingErrorAction.REPORT
                    )

                    .decode(ByteBuffer.wrap(bytes))

                    .toString();

        } catch (CharacterCodingException exception) {

            throw unsupportedText();
        }
    }

    private ResponseStatusException unsupportedText() {

        return new ResponseStatusException(
                HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                "File is not supported by the UTF-8 text editor"
        );
    }

    // =========================================================
    // CONTENT VERSION
    // =========================================================

    private String calculateVersion(byte[] content) {

        try {

            byte[] hash = MessageDigest

                    .getInstance("SHA-256")

                    .digest(content);

            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException exception) {

            throw new IllegalStateException(
                    "SHA-256 is unavailable",
                    exception
            );
        }
    }

    // =========================================================
    // MONACO LANGUAGE DETECTION
    // =========================================================

    private String detectLanguage(String name) {

        if ("Dockerfile".equalsIgnoreCase(name)) {

            return "dockerfile";
        }

        return switch (RemotePathUtils.extension(name)) {

            case "java" -> "java";

            case "kt", "kts" -> "kotlin";

            case "py" -> "python";

            case "js", "jsx", "mjs" -> "javascript";

            case "ts", "tsx" -> "typescript";

            case "json" -> "json";

            case "yaml", "yml" -> "yaml";

            case "xml" -> "xml";

            case "html", "htm" -> "html";

            case "css" -> "css";

            case "scss" -> "scss";

            case "sql" -> "sql";

            case "sh", "bash" -> "shell";

            case "md" -> "markdown";

            case "ini", "properties", "conf" -> "ini";

            case "go" -> "go";

            case "rs" -> "rust";

            case "c", "cpp", "h", "hpp" -> "cpp";

            case "cs" -> "csharp";

            case "php" -> "php";

            case "rb" -> "ruby";

            case "toml" -> "ini";

            default -> "plaintext";
        };
    }

    // =========================================================
    // IMAGE SIGNATURE VALIDATION
    // =========================================================

    private String detectImageType(byte[] bytes) {

        if (startsWith(
                bytes,
                0x89, 0x50, 0x4E, 0x47,
                0x0D, 0x0A, 0x1A, 0x0A)) {

            return "image/png";
        }

        if (startsWith(bytes, 0xFF, 0xD8, 0xFF)) {

            return "image/jpeg";
        }

        if (startsWith(
                bytes,
                0x47, 0x49, 0x46,
                0x38, 0x37, 0x61)

                || startsWith(
                bytes,
                0x47, 0x49, 0x46,
                0x38, 0x39, 0x61)) {

            return "image/gif";
        }

        if (bytes.length >= 12

                && startsWith(
                        bytes,
                        0x52, 0x49, 0x46, 0x46)

                && bytes[8] == 'W'

                && bytes[9] == 'E'

                && bytes[10] == 'B'

                && bytes[11] == 'P') {

            return "image/webp";
        }

        throw new ResponseStatusException(
                HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                "Image preview is not supported for this file"
        );
    }

    private boolean startsWith(
            byte[] bytes,
            int... signature) {

        if (bytes.length < signature.length) {

            return false;
        }

        for (int index = 0;
                index < signature.length;
                index++) {

            if ((bytes[index] & 0xFF)
                    != signature[index]) {

                return false;
            }
        }

        return true;
    }

    private void requireRegularFile(FileMode.Type type) {

        if (type != FileMode.Type.REGULAR) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Operation requires a regular file"
            );
        }
    }

    private void removeQuietly(
            SFTPClient client,
            String path) {

        try {

            client.rm(path);

        } catch (IOException exception) {

            log.warn("Unable to remove temporary editor file");
        }
    }
}