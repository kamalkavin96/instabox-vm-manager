package com.kamalkavin96.backend.instabox.filemanager.controller;

import com.kamalkavin96.backend.instabox.filemanager.dto.request.*;
import com.kamalkavin96.backend.instabox.filemanager.dto.response.*;
import com.kamalkavin96.backend.instabox.filemanager.api.ApiFileManagerService;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;

import jakarta.validation.Valid;


import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/instabox/machines/{machineId}/files/api")
public class ApiFileManagerController {
    private final ApiFileManagerService files;

    public ApiFileManagerController(ApiFileManagerService files) {
        this.files = files;
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> fileError(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode())
                .cacheControl(CacheControl.noStore())
                .body(Map.of("message", exception.getReason() == null ? "Remote file operation failed" : exception.getReason()));
    }

    // =========================================================
    // CONNECTION
    // =========================================================
    @GetMapping("/connection")
    public FileConnectionResponse getConnection(
            @PathVariable
            String machineId
    ) {
        return files.getConnection(machineId);
    }

    // =========================================================
    // HOME DIRECTORY
    // =========================================================
    @GetMapping("/home")
    public Map<String, String> getHome(
            @PathVariable
            String machineId
    ) {
        return Map.of("machineId", machineId, "path", files.getHome(machineId));
    }

    // =========================================================
    // LIST DIRECTORY
    // =========================================================
    @GetMapping("/list")
    public DirectoryResponse list(
            @PathVariable
            String machineId,
            @RequestParam(required = false)
            String path
    ) {
        return files.list(machineId, path);
    }

    // =========================================================
    // PROPERTIES
    // =========================================================
    @GetMapping("/properties")
    public FileEntryResponse getProperties(
            @PathVariable
            String machineId,
            @RequestParam
            String path
    ) {
        return files.getProperties(machineId, path);
    }

    // =========================================================
    // CREATE FILE
    // =========================================================
    @PostMapping("/file")
    @ResponseStatus(HttpStatus.CREATED)
    public FileOperationResponse createFile(
            @PathVariable
            String machineId,
            @Valid
            @RequestBody
            CreateFileRequest request
    ) {
        return files.createFile(machineId, request);
    }

    // =========================================================
    // CREATE DIRECTORY
    // =========================================================
    @PostMapping("/directory")
    @ResponseStatus(HttpStatus.CREATED)
    public FileOperationResponse createDirectory(
            @PathVariable
            String machineId,
            @Valid
            @RequestBody
            CreateFolderRequest request
    ) {
        return files.createDirectory(machineId, request);
    }

    // =========================================================
    // RENAME
    // =========================================================
    @PatchMapping("/rename")
    public FileOperationResponse rename(
            @PathVariable
            String machineId,
            @Valid
            @RequestBody
            RenameFileRequest request
    ) {
        return files.rename(machineId, request);
    }

    // =========================================================
    // DELETE
    // =========================================================
    @PostMapping("/delete")
    public BulkFileOperationResponse delete(
            @PathVariable
            String machineId,
            @Valid
            @RequestBody
            DeleteFilesRequest request
    ) {
        return files.delete(machineId, request);
    }

    // =========================================================
    // COPY
    // =========================================================
    @PostMapping("/copy")
    public BulkFileOperationResponse copy(
            @PathVariable
            String machineId,
            @Valid
            @RequestBody
            CopyFilesRequest request
    ) {
        return files.copy(machineId, request);
    }

    // =========================================================
    // MOVE
    // =========================================================
    @PostMapping("/move")
    public BulkFileOperationResponse move(
            @PathVariable
            String machineId,
            @Valid
            @RequestBody
            MoveFilesRequest request
    ) {
        return files.move(machineId, request);
    }

    // =========================================================
    // DUPLICATE
    // =========================================================
    @PostMapping("/duplicate")
    public FileOperationResponse duplicate(
            @PathVariable
            String machineId,
            @Valid
            @RequestBody
            DuplicateFileRequest request
    ) {
        return files.duplicate(machineId, request);
    }

    // =========================================================
    // PERMISSIONS
    // =========================================================
    @PatchMapping("/permissions")
    public BulkFileOperationResponse changePermissions(
            @PathVariable
            String machineId,
            @Valid
            @RequestBody
            FilePermissionRequest request
    ) {
        return files.changePermissions(machineId, request);
    }

    // =========================================================
    // UPLOAD
    // =========================================================
    @PostMapping(
        value = "/upload",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public FileTransferResponse upload(
            @PathVariable
            String machineId,
            @RequestParam
            String path,
            @RequestParam("files")
            List<MultipartFile> files
    ) {
        return this.files.upload(machineId, path, files);
    }

    // =========================================================
    // STREAMING DOWNLOAD
    // =========================================================
    @GetMapping("/download")
    public void download(@PathVariable String machineId, @RequestParam String path,
            HttpServletResponse response) throws IOException {
        files.download(machineId, path, response);
    }

    // =========================================================
    // READ TEXT CONTENT
    // =========================================================
    @GetMapping("/content")
    public ResponseEntity<FileContentResponse> readContent(
            @PathVariable
            String machineId,
            @RequestParam
            String path
    ) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(files.readText(machineId, path));
    }

    // =========================================================
    // UPDATE TEXT CONTENT
    // =========================================================
    @PutMapping("/content")
    public FileContentResponse updateContent(
            @PathVariable
            String machineId,
            @Valid
            @RequestBody
            UpdateFileRequest request
    ) {
        return files.updateText(machineId, request);
    }

    // =========================================================
    // IMAGE PREVIEW
    // =========================================================
    @GetMapping("/preview")
    public ResponseEntity<byte[]> preview(
            @PathVariable
            String machineId,
            @RequestParam
            String path
    ) {
        var preview = files.preview(machineId, path);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(preview.contentType()))
                .contentLength(preview.content().length)
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Security-Policy", "default-src 'none'; sandbox")
                .cacheControl(CacheControl.noStore())
                .body(preview.content());
    }
}
