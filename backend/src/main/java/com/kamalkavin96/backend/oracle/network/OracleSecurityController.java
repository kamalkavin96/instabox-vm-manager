package com.kamalkavin96.backend.oracle.network;

import com.kamalkavin96.backend.oracle.workspace.OracleWorkspaceAccess;
import com.oracle.bmc.model.BmcException;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/oracle/security/{tenancyId}")
public class OracleSecurityController {
    private final OracleWorkspaceAccess access;
    private final OracleSecurityService service;
    @ExceptionHandler(BmcException.class)
    public ResponseEntity<Map<String,String>> failed(BmcException ex){
        int status=ex.getStatusCode();
        return ResponseEntity.status(status==412?409:status>=400&&status<500?status:502)
                .body(Map.of("message",status==412?"Policy changed; refresh before editing":"OCI network operation failed ("+status+"); check IAM permissions and resource state"));
    }
    @GetMapping("/vcns") public Object vcns(HttpServletRequest req,@PathVariable String tenancyId,@RequestParam String region,@RequestParam String compartmentId,@RequestParam(required=false) String page){
        access.require(req);return service.vcns(tenancyId,region,compartmentId,page);
    }
    @GetMapping("/subnets") public Object subnets(HttpServletRequest req,@PathVariable String tenancyId,@RequestParam String region,@RequestParam String compartmentId,@RequestParam(required=false) String vcnId,@RequestParam(required=false) String page){
        access.require(req);return service.subnets(tenancyId,region,compartmentId,vcnId,page);
    }
    @GetMapping("/nsgs") public Object nsgs(HttpServletRequest req,@PathVariable String tenancyId,@RequestParam String region,@RequestParam String compartmentId,@RequestParam(required=false) String vcnId,@RequestParam(required=false) String page){
        access.require(req);return service.nsgs(tenancyId,region,compartmentId,vcnId,page);
    }
    @GetMapping("/subnets/{id}") public Object subnet(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String id,@RequestParam String region){
        access.require(req);return service.subnet(tenancyId,region,id);
    }
    @GetMapping("/policies/{kind}/{id}") public Object policy(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String kind,@PathVariable String id,@RequestParam String region){
        access.require(req);return service.policy(tenancyId,region,kind,id);
    }
    @PostMapping("/policies/{kind}/{id}/rules") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void mutate(HttpServletRequest req,@PathVariable String tenancyId,@PathVariable String kind,@PathVariable String id,@RequestParam String region,@RequestBody OracleSecurityService.Mutation input){
        access.require(req);service.mutate(tenancyId,region,kind,id,input);
    }
}
