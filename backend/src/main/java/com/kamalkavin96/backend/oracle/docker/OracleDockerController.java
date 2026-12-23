package com.kamalkavin96.backend.oracle.docker;

import com.kamalkavin96.backend.oracle.workspace.OracleWorkspaceAccess;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.Semaphore;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/oracle/workspace/{tenancyId}/{instanceId}/docker")
public class OracleDockerController {
    private final OracleWorkspaceAccess access;
    private final OracleDockerWorkspaceService workspace;
    private final OracleDockerManagementService management;
    private final OracleDockerFilesystemService files;
    private final Semaphore uploads=new Semaphore(4,true);
    private OracleDockerTarget target(HttpServletRequest req,String tenancy,String instance){
        access.require(req); return new OracleDockerTarget(tenancy,instance);
    }
    @GetMapping public ResponseEntity<Map<String,Object>> inventory(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId){
        return noStore(workspace.inventory(target(req,tenancyId,instanceId)));
    }
    @PostMapping("/management/{kind}/{action}") public ResponseEntity<OracleDockerManagementService.Result> manage(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId,@PathVariable String kind,@PathVariable String action,@RequestBody OracleDockerManagementService.Request body){
        return noStore(management.execute(target(req,tenancyId,instanceId),kind,action,body));
    }
    @GetMapping("/workspace/stats") public ResponseEntity<OracleDockerWorkspaceService.Metrics> stats(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId){
        return noStore(workspace.stats(target(req,tenancyId,instanceId)));
    }
    @GetMapping("/workspace/details") public ResponseEntity<Map<String,Object>> details(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId,@RequestParam String kind,@RequestParam String id){
        return noStore(workspace.details(target(req,tenancyId,instanceId),kind,id));
    }
    @GetMapping("/workspace/files") public ResponseEntity<OracleDockerFilesystemService.Listing> list(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId,@RequestParam String kind,@RequestParam String id,@RequestParam(defaultValue="/") String path){
        return noStore(files.list(target(req,tenancyId,instanceId),kind,id,path));
    }
    @GetMapping("/workspace/files/content") public ResponseEntity<byte[]> content(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId,@RequestParam String kind,@RequestParam String id,@RequestParam String path,@RequestParam(defaultValue="false") boolean preview){
        byte[] data=files.read(target(req,tenancyId,instanceId),kind,id,path,preview);
        String name=path.substring(path.lastIndexOf('/')+1).replaceAll("[\\p{Cntrl}]","_");
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(MediaType.APPLICATION_OCTET_STREAM)
            .header("X-Content-Type-Options","nosniff").header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename(name.isBlank()?"download":name,StandardCharsets.UTF_8).build().toString())
            .contentLength(data.length).body(data);
    }
    @PutMapping(value="/workspace/files/content",consumes=MediaType.APPLICATION_OCTET_STREAM_VALUE)
    public ResponseEntity<Map<String,String>> upload(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId,@RequestParam String kind,@RequestParam String id,@RequestParam String path,@RequestParam(defaultValue="false") boolean overwrite) throws IOException {
        OracleDockerTarget t=target(req,tenancyId,instanceId);
        if(req.getContentLengthLong()>OracleDockerFilesystemService.MAX_FILE_BYTES)throw OracleDockerWorkspaceService.error(HttpStatus.PAYLOAD_TOO_LARGE,"Upload limited to 8 MiB.");
        if(!uploads.tryAcquire())throw OracleDockerWorkspaceService.error(HttpStatus.TOO_MANY_REQUESTS,"Upload capacity reached.");
        try(var in=req.getInputStream()){files.write(t,kind,id,path,overwrite,in.readNBytes(OracleDockerFilesystemService.MAX_FILE_BYTES+1));}
        finally{uploads.release();}
        return noStore(Map.of("message","File saved."));
    }
    @PostMapping("/workspace/files/operation") public ResponseEntity<Map<String,String>> operate(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId,@RequestParam String kind,@RequestParam String id,@RequestBody OracleDockerFilesystemService.Operation op){
        files.operate(target(req,tenancyId,instanceId),kind,id,op);return noStore(Map.of("message","File operation completed."));
    }
    private <T> ResponseEntity<T> noStore(T data){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(data);}
    @ExceptionHandler(ResponseStatusException.class) public ResponseEntity<Map<String,String>> error(ResponseStatusException e){
        return ResponseEntity.status(e.getStatusCode()).cacheControl(CacheControl.noStore()).body(Map.of("message",e.getReason()==null?"Docker operation failed":e.getReason()));
    }
    @ExceptionHandler(IOException.class) public ResponseEntity<Map<String,String>> error(IOException e){
        return ResponseEntity.status(502).cacheControl(CacheControl.noStore()).body(Map.of("message","Docker I/O operation failed"));
    }
}
