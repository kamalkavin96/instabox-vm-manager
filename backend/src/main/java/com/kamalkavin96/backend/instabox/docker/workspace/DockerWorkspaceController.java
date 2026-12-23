package com.kamalkavin96.backend.instabox.docker.workspace;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/instabox/machines/{machineId}/docker/workspace")
public class DockerWorkspaceController {
    private final DockerWorkspaceService workspace;
    private final DockerFilesystemService files;
    private final java.util.concurrent.Semaphore uploads = new java.util.concurrent.Semaphore(4, true);

    @GetMapping("/stats")
    public ResponseEntity<DockerWorkspaceService.Metrics> stats(@PathVariable String machineId) {
        return noStore(workspace.stats(machineId));
    }
    @GetMapping("/details")
    public ResponseEntity<Map<String,Object>> details(@PathVariable String machineId, @RequestParam String kind, @RequestParam String id) {
        return noStore(workspace.details(machineId, kind, id));
    }
    @GetMapping("/files")
    public ResponseEntity<DockerFilesystemService.Listing> list(@PathVariable String machineId, @RequestParam String kind,
            @RequestParam String id, @RequestParam(defaultValue="/") String path) {
        return noStore(files.list(machineId,kind,id,path));
    }
    @GetMapping("/files/content")
    public ResponseEntity<byte[]> content(@PathVariable String machineId, @RequestParam String kind, @RequestParam String id,
            @RequestParam String path, @RequestParam(defaultValue="false") boolean preview) {
        byte[] data = files.read(machineId,kind,id,path,preview);
        String name = path.substring(path.lastIndexOf('/')+1).replaceAll("[\\p{Cntrl}]", "_");
        if (name.isBlank()) name = "download";
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name, StandardCharsets.UTF_8).build().toString())
                .contentLength(data.length).body(data);
    }
    @PutMapping(value="/files/content", consumes=MediaType.APPLICATION_OCTET_STREAM_VALUE)
    public ResponseEntity<Map<String,String>> upload(@PathVariable String machineId, @RequestParam String kind,
            @RequestParam String id, @RequestParam String path, @RequestParam(defaultValue="false") boolean overwrite,
            HttpServletRequest request) throws IOException {
        workspace.requireMachine(machineId);
        if (request.getContentLengthLong() > DockerFilesystemService.MAX_FILE_BYTES)
            throw DockerWorkspaceService.error(HttpStatus.PAYLOAD_TOO_LARGE, "Upload limited to 8 MiB.");
        if (!uploads.tryAcquire()) throw DockerWorkspaceService.error(HttpStatus.TOO_MANY_REQUESTS, "Upload capacity reached. Retry shortly.");
        try (var in = request.getInputStream()) {
            byte[] data = in.readNBytes(DockerFilesystemService.MAX_FILE_BYTES + 1);
            files.write(machineId,kind,id,path,overwrite,data);
        } finally { uploads.release(); }
        return noStore(Map.of("message","File saved."));
    }
    @PostMapping("/files/operation")
    public ResponseEntity<Map<String,String>> operate(@PathVariable String machineId, @RequestParam String kind,
            @RequestParam String id, @RequestBody DockerFilesystemService.Operation operation) {
        files.operate(machineId,kind,id,operation);
        return noStore(Map.of("message","File operation completed."));
    }
    private <T> ResponseEntity<T> noStore(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String,String>> handle(ResponseStatusException e) {
        return ResponseEntity.status(e.getStatusCode()).cacheControl(CacheControl.noStore())
                .body(Map.of("message", e.getReason() == null ? "Docker workspace operation failed." : e.getReason()));
    }
}
