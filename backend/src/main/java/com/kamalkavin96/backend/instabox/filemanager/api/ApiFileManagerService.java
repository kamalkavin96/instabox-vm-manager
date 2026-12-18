package com.kamalkavin96.backend.instabox.filemanager.api;

import com.kamalkavin96.backend.instabox.filemanager.dto.request.*;
import com.kamalkavin96.backend.instabox.filemanager.dto.response.*;
import com.kamalkavin96.backend.instabox.filemanager.dto.response.BulkFileOperationResponse.ItemResult;
import com.kamalkavin96.backend.instabox.filemanager.dto.response.FileTransferResponse.TransferItem;
import com.kamalkavin96.backend.instabox.filemanager.enums.FileType;
import com.kamalkavin96.backend.instabox.filemanager.enums.FileConflictPolicy;
import com.kamalkavin96.backend.instabox.filemanager.properties.FileManagerProperties;
import com.kamalkavin96.backend.instabox.filemanager.service.FilePreviewService.PreviewData;
import com.kamalkavin96.backend.instabox.filemanager.utils.RemotePathUtils;
import com.kamalkavin96.backend.instabox.filemanager.api.InstaboxFileApiClient.Target;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;

import java.io.*;
import java.net.http.HttpRequest;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.*;

import static com.kamalkavin96.backend.instabox.filemanager.api.InstaboxFileApiClient.error;

@Service
public class ApiFileManagerService {
    private static final System.Logger LOG = System.getLogger(ApiFileManagerService.class.getName());
    private static final String HOME = "/data/home";
    private static final long MAX_PROVIDER_UPLOAD = 5L * 1024 * 1024 * 1024;
    private final InstaboxFileApiClient api;
    private final FileManagerProperties limits;

    public ApiFileManagerService(InstaboxFileApiClient api, FileManagerProperties limits) {
        this.api = api;
        this.limits = limits;
    }

    /** Local credential readiness only. The first list verifies actual filesystem access. */
    public FileConnectionResponse getConnection(String machineId) {
        api.target(machineId);
        return new FileConnectionResponse(machineId, true, true, "API_READY", HOME,
                "Organization API key configured. Filesystem access is checked when opened.", Instant.now());
    }

    public String getHome(String machineId) {
        api.target(machineId);
        return HOME;
    }

    public DirectoryResponse list(String machineId, String requestedPath) {
        Target target = api.target(machineId);
        String path = checked(requestedPath == null || requestedPath.isBlank() ? HOME : requestedPath);
        long started = System.nanoTime();
        JsonNode result = api.list(target, path);
        if (!"dir".equals(result.path("type").asText())) {
            throw error(HttpStatus.BAD_REQUEST, "Path is not a directory");
        }
        String canonical = checked(result.path("path").asText(path));
        List<FileEntryResponse> entries = new ArrayList<>();
        int cap = Math.min(5000, limits.getMaxDirectoryEntries());
        boolean truncated = result.path("truncated").asBoolean(false);
        for (JsonNode node : result.path("entries")) {
            if (entries.size() >= cap) { truncated = true; break; }
            String name = node.path("name").asText("");
            if (name.isEmpty() || ".".equals(name) || "..".equals(name)
                    || name.contains("/") || name.indexOf(0) >= 0) continue;
            String child = "/".equals(canonical) ? "/" + name : canonical + "/" + name;
            entries.add(fromListing(node, name, child));
        }
        long dirs = entries.stream().filter(e -> e.type() == FileType.DIRECTORY).count();
        long files = entries.stream().filter(e -> e.type() == FileType.FILE).count();
        LOG.log(System.Logger.Level.DEBUG, "REST file list: vmId={0}, entries={1}, elapsedMs={2}",
                machineId, entries.size(), (System.nanoTime() - started) / 1_000_000);
        return new DirectoryResponse(machineId, canonical, RemotePathUtils.parent(canonical), HOME,
                entries.size(), dirs, files, List.copyOf(entries), truncated);
    }

    public FileEntryResponse getProperties(String machineId, String requestedPath) {
        var result = command(api.target(machineId), "stat", Map.of("path", checked(requestedPath)));
        String path = checked(result.path("path").asText());
        String mode = result.path("mode").asText();
        return entry(RemotePathUtils.name(path), path, typeOfMode(mode), result.path("size").asLong(),
                mode, millis(result, "mtime"), millis(result, "atime"),
                result.path("uid").asInt(-1), result.path("gid").asInt(-1));
    }

    private FileEntryResponse fromListing(JsonNode node, String name, String path) {
        FileType type = switch (node.path("type").asText()) {
            case "dir" -> FileType.DIRECTORY;
            case "file" -> FileType.FILE;
            case "symlink" -> FileType.SYMBOLIC_LINK;
            default -> FileType.OTHER;
        };
        Instant modified = null;
        try { modified = Instant.parse(node.path("modTime").asText()); } catch (RuntimeException ignored) {}
        return entry(name, path, type, node.path("size").asLong(), node.path("mode").asText(""),
                modified, null, -1, -1);
    }

    private static FileEntryResponse entry(String name, String path, FileType type, long size,
            String mode, Instant modified, Instant accessed, int uid, int gid) {
        String permissions = "";
        String symbolic = "";
        if (mode.length() >= 10) {
            symbolic = mode.substring(1, 10);
            int bits = 0;
            for (int group = 0; group < 3; group++) {
                int offset = group * 3;
                int digit = (symbolic.charAt(offset) == 'r' ? 4 : 0)
                        | (symbolic.charAt(offset + 1) == 'w' ? 2 : 0)
                        | ("xst".indexOf(symbolic.charAt(offset + 2)) >= 0 ? 1 : 0);
                bits = (bits << 3) | digit;
            }
            if ("sS".indexOf(symbolic.charAt(2)) >= 0) bits |= 04000;
            if ("sS".indexOf(symbolic.charAt(5)) >= 0) bits |= 02000;
            if ("tT".indexOf(symbolic.charAt(8)) >= 0) bits |= 01000;
            permissions = String.format("%03o", bits);
        }
        return new FileEntryResponse(name, path, type, size,
                type == FileType.FILE ? RemotePathUtils.extension(name) : "",
                modified, accessed, permissions, symbolic, uid, gid, name.startsWith("."),
                type == FileType.SYMBOLIC_LINK);
    }

    private static FileType typeOfMode(String mode) {
        return mode.isEmpty() ? FileType.OTHER : switch (mode.charAt(0)) {
            case '-' -> FileType.FILE;
            case 'd' -> FileType.DIRECTORY;
            case 'l' -> FileType.SYMBOLIC_LINK;
            default -> FileType.OTHER;
        };
    }

    private static Instant millis(JsonNode node, String field) {
        return node.path(field).isNumber() ? Instant.ofEpochMilli(node.path(field).asLong()) : null;
    }

    private String checked(String path) {
        String p = RemotePathUtils.normalize(path);
        if (p.getBytes(StandardCharsets.UTF_8).length > 4096) throw error(HttpStatus.BAD_REQUEST, "Path exceeds 4096 bytes");
        return p;
    }

    private String mutable(String path) {
        String p = checked(path);
        RemotePathUtils.requireNotRoot("/", p);
        return p;
    }

    private String child(String parent, String name) {
        return mutable(RemotePathUtils.join(checked(parent), name));
    }

    private JsonNode command(Target target, String operation, Map<String, Object> values) {
        Map<String, Object> args = new LinkedHashMap<>(values);
        args.put("operation", operation);
        args.put("maxDepth", limits.getMaxRecursiveDepth());
        args.put("maxEntries", limits.getMaxRecursiveEntries());
        args.put("maxEdit", limits.getMaxEditSize().toBytes());
        JsonNode response = api.command(target, RemoteFilesystemHelper.SCRIPT, args);
        if (!response.path("ok").asBoolean(false)) {
            HttpStatus status = HttpStatus.resolve(response.path("status").asInt(500));
            throw error(status == null ? HttpStatus.BAD_GATEWAY : status,
                    response.path("message").asText("Remote operation failed"));
        }
        return response;
    }

    private FileOperationResponse single(String id, String operation, String path, String destination, String label) {
        Target target = api.target(id);
        Map<String, Object> args = new LinkedHashMap<>();
        args.put("path", mutable(path));
        if (destination != null) args.put("destination", mutable(destination));
        command(target, operation, args);
        return FileOperationResponse.success(label, destination == null ? path : destination, "Operation completed");
    }

    public FileOperationResponse createFile(String id, CreateFileRequest r) {
        return single(id, "create-file", child(r.path(), r.name()), null, "CREATE_FILE");
    }
    public FileOperationResponse createDirectory(String id, CreateFolderRequest r) {
        return single(id, "mkdir", child(r.path(), r.name()), null, "CREATE_DIRECTORY");
    }
    public FileOperationResponse rename(String id, RenameFileRequest r) {
        String source = mutable(r.path());
        return single(id, "rename", source, child(RemotePathUtils.parent(source), r.newName()), "RENAME");
    }
    public FileOperationResponse duplicate(String id, DuplicateFileRequest r) {
        String source = mutable(r.path());
        return single(id, "duplicate", source, child(RemotePathUtils.parent(source), r.newName()), "DUPLICATE");
    }

    private BulkFileOperationResponse bulk(String id, String operation, List<String> paths, Map<String, Object> extra) {
        Target target = api.target(id);
        if (paths == null || paths.isEmpty() || paths.size() > 100) throw error(HttpStatus.BAD_REQUEST, "Select 1–100 files");
        Map<String, Object> args = new LinkedHashMap<>(extra);
        args.put("paths", paths.stream().map(this::mutable).toList());
        JsonNode result = command(target, operation, args);
        List<ItemResult> rows = new ArrayList<>();
        for (JsonNode node : result.path("results")) {
            rows.add(new ItemResult(node.path("source").asText(),
                    node.path("destination").isNull() ? null : node.path("destination").asText(null),
                    node.path("status").asText(), node.path("message").asText()));
        }
        if (rows.size() != paths.size()) throw error(HttpStatus.BAD_GATEWAY, "Incomplete operation result; refresh before retrying");
        return BulkFileOperationResponse.of(operation.toUpperCase(Locale.ROOT), rows);
    }
    public BulkFileOperationResponse delete(String id, DeleteFilesRequest r) {
        return bulk(id, "delete", r.paths(), Map.of("recursive", r.recursive()));
    }
    public BulkFileOperationResponse copy(String id, CopyFilesRequest r) {
        return bulk(id, "copy", r.paths(), Map.of("destination", checked(r.destination()), "skip", r.conflictPolicy() == FileConflictPolicy.SKIP));
    }
    public BulkFileOperationResponse move(String id, MoveFilesRequest r) {
        return bulk(id, "move", r.paths(), Map.of("destination", checked(r.destination()), "skip", r.conflictPolicy() == FileConflictPolicy.SKIP));
    }
    public BulkFileOperationResponse changePermissions(String id, FilePermissionRequest r) {
        if (!r.permissions().matches("[0-7]{3}")) throw error(HttpStatus.BAD_REQUEST, "Invalid permissions");
        return bulk(id, "chmod", r.paths(), Map.of("permissions", r.permissions()));
    }

    public FileTransferResponse upload(String id, String path, List<MultipartFile> files) {
        Target target = api.target(id);
        if (files == null || files.isEmpty() || files.size() > 100) throw error(HttpStatus.BAD_REQUEST, "Select 1–100 files");
        long total = 0;
        long cap = Math.min(MAX_PROVIDER_UPLOAD, limits.getMaxUploadSize().toBytes());
        for (MultipartFile file : files) {
            if (file.getSize() > cap - total) throw error(HttpStatus.PAYLOAD_TOO_LARGE, "Maximum upload size exceeded");
            total += file.getSize();
        }
        List<TransferItem> rows = new ArrayList<>();
        for (MultipartFile file : files) {
            String name = file.getOriginalFilename();
            String destination = null;
            String stage = null;
            try {
                destination = child(path, name);
                stage = stage(destination);
                var body = file.getSize() == 0 ? HttpRequest.BodyPublishers.noBody()
                        : HttpRequest.BodyPublishers.fromPublisher(HttpRequest.BodyPublishers.ofInputStream(() -> {
                            try { return file.getInputStream(); } catch (IOException e) { throw new UncheckedIOException(e); }
                        }), file.getSize());
                var written = api.upload(target, stage, body);
                if (written.path("size").asLong(-1) != file.getSize()) {
                    throw error(HttpStatus.BAD_GATEWAY, "Upload size mismatch");
                }
                command(target, "publish", Map.of("path", destination, "stage", stage));
                rows.add(new TransferItem(name, destination, file.getSize(), true, "Uploaded successfully"));
            } catch (RuntimeException e) {
                if (stage != null) cleanup(target, stage);
                rows.add(new TransferItem(name == null ? "" : name, destination, file.getSize(), false,
                        e instanceof ResponseStatusException r ? r.getReason() : "Upload failed; refresh before retrying"));
            }
        }
        return FileTransferResponse.of(rows);
    }

    private String stage(String destination) {
        return child(RemotePathUtils.parent(destination), ".filemanager-api-" + UUID.randomUUID() + ".tmp");
    }

    private void cleanup(Target target, String stage) {
        try { command(target, "cleanup", Map.of("path", stage)); } catch (RuntimeException ignored) {
            // A connection loss may leave a randomly named staging file; never delete the destination.
        }
    }

    /** Validate upstream status before committing downstream headers. Streaming, no full file buffer. */
    public void download(String id, String requestedPath, HttpServletResponse response) throws IOException {
        String path = checked(requestedPath);
        var upstream = api.download(api.target(id), path);
        try (InputStream input = upstream.body()) {
            response.setContentType("application/octet-stream");
            response.setHeader("Content-Disposition", ContentDisposition.attachment()
                    .filename(RemotePathUtils.name(path), StandardCharsets.UTF_8).build().toString());
            response.setHeader("X-Content-Type-Options", "nosniff");
            response.setHeader("Cache-Control", "no-store");
            upstream.headers().firstValueAsLong("Content-Length").ifPresent(response::setContentLengthLong);
            input.transferTo(response.getOutputStream());
            response.flushBuffer();
        }
    }

    private byte[] readBytes(Target target, String path, long cap) {
        var upstream = api.download(target, path);
        try (InputStream input = upstream.body()) {
            if (upstream.headers().firstValueAsLong("Content-Length").orElse(0) > cap
                    || cap >= Integer.MAX_VALUE) throw error(HttpStatus.PAYLOAD_TOO_LARGE, "File exceeds maximum allowed size");
            byte[] data = input.readNBytes((int) cap + 1);
            if (data.length > cap) throw error(HttpStatus.PAYLOAD_TOO_LARGE, "File exceeds maximum allowed size");
            long length = upstream.headers().firstValueAsLong("Content-Length").orElse(-1);
            if (length >= 0 && length != data.length) throw error(HttpStatus.BAD_GATEWAY, "Incomplete file read");
            return data;
        } catch (IOException e) {
            throw error(HttpStatus.BAD_GATEWAY, "Unable to read remote file");
        }
    }

    public FileContentResponse readText(String id, String requestedPath) {
        Target target = api.target(id);
        String path = checked(requestedPath);
        byte[] bytes = readBytes(target, path, limits.getMaxEditSize().toBytes());
        // The download contract has no modified timestamp. Do not invent one or issue another round trip.
        return text(path, bytes, null);
    }

    public FileContentResponse updateText(String id, UpdateFileRequest r) {
        Target target = api.target(id);
        String path = mutable(r.path());
        byte[] bytes = r.content().getBytes(StandardCharsets.UTF_8);
        if (bytes.length > limits.getMaxEditSize().toBytes()) throw error(HttpStatus.PAYLOAD_TOO_LARGE, "File exceeds editor limit");
        decodeText(bytes);
        if (!r.version().matches("[0-9a-f]{64}")) throw error(HttpStatus.BAD_REQUEST, "Invalid file version");
        String stage = stage(path);
        try {
            JsonNode written = api.upload(target, stage, HttpRequest.BodyPublishers.ofByteArray(bytes));
            if (written.path("size").asLong(-1) != bytes.length || !calculateVersion(bytes).equals(written.path("sha256").asText())) {
                throw error(HttpStatus.BAD_GATEWAY, "Upload integrity check failed");
            }
            JsonNode metadata = command(target, "replace", Map.of("path", path, "stage", stage, "version", r.version()));
            return text(path, bytes, millis(metadata, "mtime"));
        } catch (RuntimeException e) {
            cleanup(target, stage);
            throw e;
        }
    }

    private FileContentResponse text(String path, byte[] bytes, Instant modified) {
        String name = RemotePathUtils.name(path);
        return new FileContentResponse(name, path, decodeText(bytes), "UTF-8",
                detectLanguage(name), bytes.length, calculateVersion(bytes), modified, true);
    }

    public PreviewData preview(String id, String requestedPath) {
        String path = checked(requestedPath);
        byte[] bytes = readBytes(api.target(id), path, limits.getMaxPreviewSize().toBytes());
        return new PreviewData(RemotePathUtils.name(path), detectImageType(bytes), bytes);
    }

    private String decodeText(byte[] bytes) {
        for (byte value : bytes) {
            if (value == 0) {
                throw unsupportedText();
            }
        }
        try {
            return StandardCharsets.UTF_8
                    .newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes))
                    .toString();
        } catch (CharacterCodingException exception) {
            throw unsupportedText();
        }
    }

    private ResponseStatusException unsupportedText() {
        return new ResponseStatusException(
                HttpStatus.UNSUPPORTED_MEDIA_TYPE, "File is not supported by the UTF-8 text editor");
    }

    // =========================================================
    // CONTENT VERSION
    // =========================================================
    private String calculateVersion(byte[] content) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(content);
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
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
        if (startsWith(bytes, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) {
            return "image/png";
        }
        if (startsWith(bytes, 0xFF, 0xD8, 0xFF)) {
            return "image/jpeg";
        }
        if (startsWith(bytes, 0x47, 0x49, 0x46, 0x38, 0x37, 0x61)
                || startsWith(bytes, 0x47, 0x49, 0x46, 0x38, 0x39, 0x61)) {
            return "image/gif";
        }
        if (bytes.length >= 12
                && startsWith(bytes, 0x52, 0x49, 0x46, 0x46)
                && bytes[8] == 'W'
                && bytes[9] == 'E'
                && bytes[10] == 'B'
                && bytes[11] == 'P') {
            return "image/webp";
        }
        throw new ResponseStatusException(
                HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Image preview is not supported for this file");
    }

    private boolean startsWith(byte[] bytes, int... signature) {
        if (bytes.length < signature.length) {
            return false;
        }
        for (int index = 0; index < signature.length; index++) {
            if ((bytes[index] & 0xFF) != signature[index]) {
                return false;
            }
        }
        return true;
    }

}
