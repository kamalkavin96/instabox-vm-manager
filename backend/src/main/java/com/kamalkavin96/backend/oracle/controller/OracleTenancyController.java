package com.kamalkavin96.backend.oracle.controller;

import com.kamalkavin96.backend.oracle.dto.request.tenancy.*;
import com.kamalkavin96.backend.oracle.dto.response.tenancy.*;

import com.kamalkavin96.backend.oracle.services.OracleTenancyService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/oracle/tenancies")
public class OracleTenancyController {

    private final OracleTenancyService tenancyService;

    // CREATE

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OracleTenancyResponse createTenancy(

            @Valid
            @RequestBody
            OracleTenancyCreateRequest request

    ) {

        return tenancyService.createTenancy(request);
    }

    // GET ALL

    @GetMapping
    public List<OracleTenancyResponse> getAllTenancies() {

        return tenancyService.getAllTenancies();
    }

    // GET BY DATABASE ID

    @GetMapping("/id/{id}")
    public OracleTenancyResponse getTenancyById(

            @PathVariable Long id

    ) {

        return tenancyService.getTenancyById(id);
    }

    // GET BY TENANCY OCID

    @GetMapping("/{tenancyId}")
    public OracleTenancyResponse getTenancy(

            @PathVariable String tenancyId

    ) {

        return tenancyService.getTenancy(tenancyId);
    }

    // UPDATE

    @PutMapping("/{tenancyId}")
    public OracleTenancyResponse updateTenancy(

            @PathVariable String tenancyId,

            @Valid
            @RequestBody
            OracleTenancyUpdateRequest request

    ) {

        return tenancyService.updateTenancy(

                tenancyId,

                request
        );
    }

    // DELETE

    @DeleteMapping("/{tenancyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTenancy(

            @PathVariable String tenancyId

    ) {

        tenancyService.deleteTenancy(tenancyId);
    }

    // SYNC

    @PostMapping("/{tenancyId}/sync")
    public OracleTenancyResponse syncTenancy(

            @PathVariable String tenancyId

    ) {

        return tenancyService.syncTenancy(tenancyId);
    }

    // GET METADATA

    @GetMapping("/{tenancyId}/details")
    public Map<String, Object> getTenancyDetails(

            @PathVariable String tenancyId

    ) {

        return tenancyService.getTenancyDetails(
                tenancyId
        );
    }

    // VERIFY NEW CREDENTIALS

    @PostMapping("/verify")
    public OracleCredentialVerificationResponse verifyNewCredentials(

            @Valid
            @RequestBody
            OracleTenancyCreateRequest request

    ) {

        return tenancyService.verifyNewCredentials(
                request
        );
    }

    // VERIFY EXISTING CREDENTIALS

    @PostMapping("/{tenancyId}/verify")
    public OracleCredentialVerificationResponse verifyCredentials(

            @PathVariable String tenancyId

    ) {

        return tenancyService.verifyCredentials(
                tenancyId
        );
    }

    // GET SUBSCRIBED REGIONS

    @GetMapping("/{tenancyId}/regions")
    public List<OracleRegionResponse> getSubscribedRegions(

            @PathVariable String tenancyId

    ) {

        return tenancyService.getSubscribedRegions(
                tenancyId
        );
    }

    // GET ALL AVAILABLE REGIONS

    @GetMapping("/{tenancyId}/regions/available")
    public List<OracleAvailableRegionResponse> getAvailableRegions(

            @PathVariable String tenancyId

    ) {

        return tenancyService.getAvailableRegions(
                tenancyId
        );
    }

    // GET CURRENT IAM USER

    @GetMapping("/{tenancyId}/user")
    public Map<String, Object> getCurrentUser(

            @PathVariable String tenancyId

    ) {

        return tenancyService.getCurrentUser(
                tenancyId
        );
    }

    // GET TENANCIES BY REGION

    @GetMapping("/region/{region}")
    public List<OracleTenancyResponse> getTenanciesByRegion(

            @PathVariable String region

    ) {

        return tenancyService.getTenanciesByRegion(
                region
        );
    }

    // GET TENANCIES BY STATUS

    @GetMapping("/status/{verified}")
    public List<OracleTenancyResponse> getTenanciesByStatus(

            @PathVariable boolean verified

    ) {

        return tenancyService.getTenanciesByStatus(
                verified
        );
    }
}