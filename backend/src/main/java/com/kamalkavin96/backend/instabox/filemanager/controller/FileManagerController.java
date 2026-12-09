package com.kamalkavin96.backend.instabox.filemanager.controller;

import java.nio.charset.StandardCharsets;

import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;

import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import com.kamalkavin96.backend.instabox.filemanager.dto.request.*;

import com.kamalkavin96.backend.instabox.filemanager.dto.response.*;

import com.kamalkavin96.backend.instabox.filemanager.service.FileManagerService;
import com.kamalkavin96.backend.instabox.filemanager.service.FileOperationService;
import com.kamalkavin96.backend.instabox.filemanager.service.FileTransferService;
import com.kamalkavin96.backend.instabox.filemanager.service.FilePreviewService;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/instabox/machines/{machineId}/files")
public class FileManagerController {

    private final FileManagerService fileManagerService;

    private final FileOperationService fileOperationService;

    private final FileTransferService fileTransferService;

    private final FilePreviewService filePreviewService;

    // =========================================================
    // CONNECTION
    // =========================================================

    @GetMapping("/connection")
    public FileConnectionResponse getConnection(
            @PathVariable String machineId) {

        return fileManagerService.getConnection(
                machineId
        );
    }

    // =========================================================
    // HOME DIRECTORY
    // =========================================================

    @GetMapping("/home")
    public Map<String, String> getHome(
            @PathVariable String machineId) {

        return Map.of(
                "machineId",
                machineId,
                "path",
                fileManagerService.getHome(machineId)
        );
    }

    // =========================================================
    // LIST DIRECTORY
    // =========================================================

    @GetMapping("/list")
    public DirectoryResponse list(
            @PathVariable String machineId,
            @RequestParam(required = false) String path) {

        return fileManagerService.list(
                machineId,
                path
        );
    }

    // =========================================================
    // PROPERTIES
    // =========================================================

    @GetMapping("/properties")
    public FileEntryResponse getProperties(
            @PathVariable String machineId,
            @RequestParam String path) {

        return fileManagerService.getProperties(
                machineId,
                path
        );
    }

    // =========================================================
    // CREATE FILE
    // =========================================================

    @PostMapping("/file")
    @ResponseStatus(HttpStatus.CREATED)
    public FileOperationResponse createFile(
            @PathVariable String machineId,
            @Valid @RequestBody CreateFileRequest request) {

        return fileManagerService.createFile(
                machineId,
                request
        );
    }

    // =========================================================
    // CREATE DIRECTORY
    // =========================================================

    @PostMapping("/directory")
    @ResponseStatus(HttpStatus.CREATED)
    public FileOperationResponse createDirectory(
            @PathVariable String machineId,
            @Valid @RequestBody CreateFolderRequest request) {

        return fileManagerService.createDirectory(
                machineId,
                request
        );
    }

    // =========================================================
    // RENAME
    // =========================================================

    @PatchMapping("/rename")
    public FileOperationResponse rename(
            @PathVariable String machineId,
            @Valid @RequestBody RenameFileRequest request) {

        return fileManagerService.rename(
                machineId,
                request
        );
    }

    // =========================================================
    // DELETE
    // =========================================================

    @PostMapping("/delete")
    public BulkFileOperationResponse delete(
            @PathVariable String machineId,
            @Valid @RequestBody DeleteFilesRequest request) {

        return fileOperationService.delete(
                machineId,
                request
        );
    }

    // =========================================================
    // COPY
    // =========================================================

    @PostMapping("/copy")
    public BulkFileOperationResponse copy(
            @PathVariable String machineId,
            @Valid @RequestBody CopyFilesRequest request) {

        return fileOperationService.copy(
                machineId,
                request
        );
    }

    // =========================================================
    // MOVE
    // =========================================================

    @PostMapping("/move")
    public BulkFileOperationResponse move(
            @PathVariable String machineId,
            @Valid @RequestBody MoveFilesRequest request) {

        return fileOperationService.move(
                machineId,
                request
        );
    }

    // =========================================================
    // DUPLICATE
    // =========================================================

    @PostMapping("/duplicate")
    public FileOperationResponse duplicate(
            @PathVariable String machineId,
            @Valid @RequestBody DuplicateFileRequest request) {

        return fileOperationService.duplicate(
                machineId,
                request
        );
    }

    // =========================================================
    // PERMISSIONS
    // =========================================================

    @PatchMapping("/permissions")
    public BulkFileOperationResponse changePermissions(
            @PathVariable String machineId,
            @Valid @RequestBody FilePermissionRequest request) {

        return fileOperationService.changePermissions(
                machineId,
                request
        );
    }

    // =========================================================
    // UPLOAD
    // =========================================================

    @PostMapping(
            value = "/upload",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public FileTransferResponse upload(
            @PathVariable String machineId,
            @RequestParam String path,
            @RequestParam("files") List<MultipartFile> files) {

        return fileTransferService.upload(
                machineId,
                path,
                files
        );
    }

    // =========================================================
    // STREAMING DOWNLOAD
    // =========================================================

    @GetMapping("/download")
    public ResponseEntity<StreamingResponseBody> download(
            @PathVariable String machineId,
            @RequestParam String path) {

        var info = fileTransferService.getDownloadInfo(
                machineId,
                path
        );

        StreamingResponseBody body = output ->

                fileTransferService.download(
                        machineId,
                        info.path(),
                        output
                );

        ContentDisposition disposition =
                ContentDisposition.attachment()

                        .filename(
                                info.name(),
                                StandardCharsets.UTF_8
                        )

                        .build();

        return ResponseEntity.ok()

                .contentType(
                        MediaType.APPLICATION_OCTET_STREAM
                )

                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        disposition.toString()
                )

                .header(
                        "X-Content-Type-Options",
                        "nosniff"
                )

                .cacheControl(CacheControl.noStore())

                .body(body);
    }

    // =========================================================
    // READ TEXT CONTENT
    // =========================================================

    @GetMapping("/content")
    public ResponseEntity<FileContentResponse> readContent(
            @PathVariable String machineId,
            @RequestParam String path) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        filePreviewService.readText(
                                machineId,
                                path
                        )
                );
    }

    // =========================================================
    // UPDATE TEXT CONTENT
    // =========================================================

    @PutMapping("/content")
    public FileContentResponse updateContent(
            @PathVariable String machineId,
            @Valid @RequestBody UpdateFileRequest request) {

        return filePreviewService.updateText(
                machineId,
                request
        );
    }

    // =========================================================
    // IMAGE PREVIEW
    // =========================================================

    @GetMapping("/preview")
    public ResponseEntity<byte[]> preview(
            @PathVariable String machineId,
            @RequestParam String path) {

        var preview = filePreviewService.preview(
                machineId,
                path
        );

        return ResponseEntity.ok()

                .contentType(
                        MediaType.parseMediaType(
                                preview.contentType()
                        )
                )

                .contentLength(
                        preview.content().length
                )

                .header(
                        "X-Content-Type-Options",
                        "nosniff"
                )

                .header(
                        "Content-Security-Policy",
                        "default-src 'none'; sandbox"
                )

                .cacheControl(CacheControl.noStore())

                .body(preview.content());
    }
}