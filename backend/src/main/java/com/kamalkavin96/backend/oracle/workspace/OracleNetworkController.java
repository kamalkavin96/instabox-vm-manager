package com.kamalkavin96.backend.oracle.workspace;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/oracle/network")
public class OracleNetworkController {
    private final OracleWorkspaceAccess access;
    private final OracleNetworkService services;
    @ExceptionHandler(com.oracle.bmc.model.BmcException.class)
    public org.springframework.http.ResponseEntity<java.util.Map<String,String>> oci(com.oracle.bmc.model.BmcException exception) {
        int status=exception.getStatusCode();
        return org.springframework.http.ResponseEntity.status(status==403||status==404?status:status==429?429:502)
            .body(java.util.Map.of("message","OCI network discovery failed; check IAM network read permissions, region and resource state"));
    }
    @GetMapping("/{tenancyId}/hosts") public List<OracleNetworkService.Host> hosts(HttpServletRequest req,@PathVariable String tenancyId,@RequestParam(required=false) String compartmentId){
        access.require(req);return services.inventory(tenancyId,compartmentId);
    }
    @GetMapping("/{tenancyId}/instances/{instanceId}") public List<OracleNetworkService.Interface> inspect(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String instanceId){
        access.require(req);return services.inspect(tenancyId,instanceId);
    }
}
