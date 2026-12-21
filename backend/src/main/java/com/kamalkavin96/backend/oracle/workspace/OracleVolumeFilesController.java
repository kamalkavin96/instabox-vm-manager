package com.kamalkavin96.backend.oracle.workspace;

import jakarta.servlet.http.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.io.*;
import java.util.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/oracle/volume-files/{tenancyId}/{volumeId}")
public class OracleVolumeFilesController {
    private final OracleWorkspaceAccess access;
    private final OracleVolumeFilesService service;
    @GetMapping("/mounts") public List<OracleVolumeFilesService.Mount> mounts(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String volumeId,@RequestParam String instanceId) throws IOException{
        access.require(req);return service.mounts(tenancyId,volumeId,instanceId);
    }
    @GetMapping("/files") public OracleSftpService.Listing list(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String volumeId,@RequestParam String instanceId,@RequestParam String root,@RequestParam String path) throws IOException{
        access.require(req);return service.list(tenancyId,volumeId,instanceId,root,path);
    }
    @GetMapping("/files/download") public void download(HttpServletRequest req,HttpServletResponse response,@PathVariable String tenancyId,@PathVariable String volumeId,@RequestParam String instanceId,@RequestParam String root,@RequestParam String path) throws IOException{
        access.require(req);response.setContentType(MediaType.APPLICATION_OCTET_STREAM_VALUE);response.setHeader("Content-Disposition","attachment");response.setHeader("X-Content-Type-Options","nosniff");
        service.download(tenancyId,volumeId,instanceId,root,path,response.getOutputStream());
    }
    @ExceptionHandler(IOException.class) public ResponseEntity<Map<String,String>> io(IOException e){return ResponseEntity.status(502).body(Map.of("message","Mount or SFTP operation failed; check device path and SSH access"));}
}
