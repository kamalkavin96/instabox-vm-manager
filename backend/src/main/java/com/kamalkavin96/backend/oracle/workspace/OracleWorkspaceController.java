package com.kamalkavin96.backend.oracle.workspace;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.util.Map;
import java.util.List;
import java.nio.charset.StandardCharsets;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/oracle/workspace/{tenancyId}/{instanceId}")
public class OracleWorkspaceController {
    private final OracleWorkspaceAccess access;
    private final OracleSshService ssh;
    private final OracleSftpService files;
    @GetMapping("/ssh") public OracleSshService.ConfigView config(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId){
        access.require(req);return ssh.view(tenancyId,instanceId);
    }
    @PutMapping("/ssh") public OracleSshService.ConfigView save(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId,@RequestBody OracleSshService.ConfigInput body){
        access.require(req);return ssh.save(tenancyId,instanceId,body);
    }
    @DeleteMapping("/ssh") public void remove(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId){access.require(req);ssh.remove(tenancyId,instanceId);}
    @PostMapping("/ssh/test") public Map<String,Boolean> test(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId){
        access.require(req);try(var l=ssh.connect(tenancyId,instanceId)){return Map.of("connected",true);}
    }
    @GetMapping("/host") public Map<String,String> host(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId) throws IOException{
        access.require(req);return ssh.inspectHost(tenancyId,instanceId);
    }
    @GetMapping("/metrics") public Map<String,String> metrics(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId) throws IOException{
        access.require(req);return ssh.metrics(tenancyId,instanceId);
    }
    @GetMapping("/files") public OracleSftpService.Listing list(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId,@RequestParam(defaultValue=".") String path) throws IOException{
        access.require(req);return files.list(tenancyId,instanceId,path);
    }
    @PostMapping("/files/operation") public void operation(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId,@RequestBody OracleSftpService.Operation body) throws IOException{
        access.require(req);files.operation(tenancyId,instanceId,body);
    }
    @PostMapping(value="/files/upload",consumes=MediaType.MULTIPART_FORM_DATA_VALUE) public void upload(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId,@RequestParam String path,@RequestPart("file") MultipartFile file) throws IOException{
        access.require(req);try(var in=file.getInputStream()){files.upload(tenancyId,instanceId,path,in,file.getSize());}
    }
    @GetMapping("/files/download") public void download(HttpServletRequest req,HttpServletResponse response,@PathVariable String tenancyId,@PathVariable String instanceId,@RequestParam String path) throws IOException{
        access.require(req);
        response.setContentType(MediaType.APPLICATION_OCTET_STREAM_VALUE);
        response.setHeader("Content-Disposition",ContentDisposition.attachment().filename(safeName(path),StandardCharsets.UTF_8).build().toString());
        response.setHeader("X-Content-Type-Options","nosniff");
        files.download(tenancyId,instanceId,path,response.getOutputStream());
    }
    @PostMapping("/files/batch")
    public List<OracleSftpService.ItemResult> batch(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId,@RequestBody List<OracleSftpService.Operation> operations) throws IOException {
        access.require(req);return files.batch(tenancyId,instanceId,operations);
    }
    @PostMapping(value="/files/upload-batch",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public List<OracleSftpService.ItemResult> uploadBatch(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId,@RequestParam String directory,@RequestPart("files") List<MultipartFile> uploads) throws IOException {
        access.require(req);return files.batchUpload(tenancyId,instanceId,directory,uploads);
    }
    @GetMapping("/files/download-zip")
    public void downloadZip(HttpServletRequest req,HttpServletResponse response,@PathVariable String tenancyId,@PathVariable String instanceId,@RequestParam(name="paths") String[] paths) throws IOException {
        access.require(req);response.setContentType("application/zip");
        response.setHeader("Content-Disposition","attachment; filename=oracle-files.zip");
        response.setHeader("X-Content-Type-Options","nosniff");
        files.downloadZip(tenancyId,instanceId,java.util.Arrays.asList(req.getParameterValues("paths")),response.getOutputStream());
    }
    private static String safeName(String path){String name=path.substring(path.lastIndexOf('/')+1).replaceAll("[\\p{Cntrl}]","_");return name.isBlank()?"download":name;}
    @ExceptionHandler(IOException.class)
    public ResponseEntity<Map<String,String>> io(IOException e){return ResponseEntity.status(502).body(Map.of("message","Remote operation failed; check SSH access, path, permissions or connection timeout"));}
}
