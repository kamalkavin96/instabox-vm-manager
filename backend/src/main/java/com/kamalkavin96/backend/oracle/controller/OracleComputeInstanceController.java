package com.kamalkavin96.backend.oracle.controller;

import com.kamalkavin96.backend.oracle.dto.request.compute.*;
import com.kamalkavin96.backend.oracle.dto.response.compute.OracleGlobalInstanceSyncResponse;
import com.kamalkavin96.backend.oracle.dto.response.compute.OracleInstanceResponse;
import com.kamalkavin96.backend.oracle.dto.response.compute.OracleInstanceSyncResponse;

import com.kamalkavin96.backend.oracle.services.OracleComputeInstanceService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/oracle/instances")
@Tag(name = "Oracle Compute Instances")
public class OracleComputeInstanceController {

        private static final String TENANCY = "/tenancy/{tenancyId}";

        private static final String INSTANCE = TENANCY + "/{instanceId}";

        private final OracleComputeInstanceService service;

        // ==================================================
        // GET ALL
        // ==================================================

        @GetMapping
        @Operation(summary = "Get all locally stored instances")
        public List<OracleInstanceResponse> getAll() {

                return service.getAllInstances();
        }

        // ==================================================
        // GET BY DATABASE ID
        // ==================================================

        @GetMapping("/id/{id}")
        public OracleInstanceResponse getById(
                        @PathVariable Long id) {

                return service.getById(id);
        }

        // ==================================================
        // GET BY TENANCY
        // ==================================================

        @GetMapping(TENANCY)
        public List<OracleInstanceResponse> getByTenancy(
                        @PathVariable String tenancyId) {

                return service.getByTenancy(tenancyId);
        }

        // ==================================================
        // GET BY COMPARTMENT
        // ==================================================

        @GetMapping(TENANCY + "/compartment/{compartmentId}")
        public List<OracleInstanceResponse> getByCompartment(
                        @PathVariable String tenancyId,
                        @PathVariable String compartmentId) {

                return service.getByCompartment(
                                tenancyId,
                                compartmentId);
        }

        // ==================================================
        // GET BY REGION
        // ==================================================

        @GetMapping(TENANCY + "/region/{region}")
        public List<OracleInstanceResponse> getByRegion(
                        @PathVariable String tenancyId,
                        @PathVariable String region) {

                return service.getByRegion(
                                tenancyId,
                                region);
        }

        // ==================================================
        // GET INSTANCE
        // ==================================================

        @GetMapping(INSTANCE)
        public OracleInstanceResponse getInstance(
                        @PathVariable String tenancyId,
                        @PathVariable String instanceId) {

                return service.getInstance(
                                tenancyId,
                                instanceId);
        }

        // ==================================================
        // GET INSTANCE DETAILS
        // ==================================================

        @GetMapping(INSTANCE + "/details")
        public Map<String, Object> getDetails(
                        @PathVariable String tenancyId,
                        @PathVariable String instanceId) {

                return service.getDetails(
                                tenancyId,
                                instanceId);
        }

        // ==================================================
        // CREATE INSTANCE
        // ==================================================

        @PostMapping(TENANCY)
        public ResponseEntity<OracleInstanceResponse> create(
                        @PathVariable String tenancyId,
                        @Valid @RequestBody OracleInstanceCreateRequest request) {

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(
                                                service.createInstance(
                                                                tenancyId,
                                                                request));
        }

        // ==================================================
        // UPDATE INSTANCE
        // ==================================================

        @PutMapping(INSTANCE)
        public OracleInstanceResponse update(
                        @PathVariable String tenancyId,
                        @PathVariable String instanceId,
                        @Valid @RequestBody OracleInstanceUpdateRequest request) {

                return service.updateInstance(
                                tenancyId,
                                instanceId,
                                request);
        }

        // ==================================================
        // INSTANCE ACTION
        // ==================================================

        @PostMapping(INSTANCE + "/actions/{action}")
        public OracleInstanceResponse executeAction(
                        @PathVariable String tenancyId,
                        @PathVariable String instanceId,
                        @PathVariable OracleInstanceAction action) {

                return service.executeAction(
                                tenancyId,
                                instanceId,
                                action);
        }

        // ==================================================
        // TERMINATE INSTANCE
        // ==================================================

        @DeleteMapping(INSTANCE)
        public ResponseEntity<Void> terminate(
                        @PathVariable String tenancyId,
                        @PathVariable String instanceId,
                        @RequestParam(defaultValue = "true") boolean preserveBootVolume) {

                service.terminateInstance(
                                tenancyId,
                                instanceId,
                                preserveBootVolume);

                return ResponseEntity.accepted().build();
        }

        // ==================================================
        // TENANCY-WIDE SYNCHRONIZATION
        // ==================================================

        @PostMapping(TENANCY + "/sync-all")
        @Operation(summary = "Synchronize all compute instances", description = """
                        Synchronizes compute instances across all ready
                        subscribed regions and accessible active compartments,
                        including the root compartment.
                        """)
        public OracleInstanceSyncResponse syncTenancyInstances(
                        @PathVariable String tenancyId) {

                return service.syncTenancyInstances(
                                tenancyId);
        }

        // ==================================================
        // COMPARTMENT AND REGION SYNCHRONIZATION
        // ==================================================

        @PostMapping(TENANCY + "/sync")
        @Operation(summary = "Synchronize instances in a compartment and region")
        public List<OracleInstanceResponse> syncInstances(
                        @PathVariable String tenancyId,
                        @RequestParam String compartmentId,
                        @RequestParam String region) {

                return service.syncInstances(
                                tenancyId,
                                compartmentId,
                                region);
        }

        // ==================================================
        // SINGLE INSTANCE SYNCHRONIZATION
        // ==================================================

        @PostMapping(INSTANCE + "/sync")
        public OracleInstanceResponse syncInstance(
                        @PathVariable String tenancyId,
                        @PathVariable String instanceId) {

                return service.syncInstance(
                                tenancyId,
                                instanceId);
        }

        // ==================================================
        // AVAILABILITY DOMAINS
        // ==================================================

        @GetMapping(TENANCY + "/catalog/availability-domains")
        public List<?> getAvailabilityDomains(
                        @PathVariable String tenancyId,
                        @RequestParam String region) {

                return service.getAvailabilityDomains(
                                tenancyId,
                                region);
        }

        // ==================================================
        // FAULT DOMAINS
        // ==================================================

        @GetMapping(TENANCY + "/catalog/fault-domains")
        public List<?> getFaultDomains(
                        @PathVariable String tenancyId,
                        @RequestParam String region,
                        @RequestParam String availabilityDomain) {

                return service.getFaultDomains(
                                tenancyId,
                                region,
                                availabilityDomain);
        }

        // ==================================================
        // COMPUTE SHAPES
        // ==================================================

        @GetMapping(TENANCY + "/catalog/shapes")
        public List<?> getShapes(
                        @PathVariable String tenancyId,
                        @RequestParam String compartmentId,
                        @RequestParam String region,
                        @RequestParam(required = false) String availabilityDomain,
                        @RequestParam(required = false) String imageId) {

                return service.getShapes(
                                tenancyId,
                                compartmentId,
                                region,
                                availabilityDomain,
                                imageId);
        }

        // ==================================================
        // OPERATING SYSTEM IMAGES
        // ==================================================

        @GetMapping(TENANCY + "/catalog/images")
        public List<?> getImages(
                        @PathVariable String tenancyId,
                        @RequestParam String compartmentId,
                        @RequestParam String region,
                        @RequestParam(required = false) String shape) {

                return service.getImages(
                                tenancyId,
                                compartmentId,
                                region,
                                shape);
        }

        // ==================================================
        // VIRTUAL CLOUD NETWORKS
        // ==================================================

        @GetMapping(TENANCY + "/catalog/vcns")
        public List<?> getVcns(
                        @PathVariable String tenancyId,
                        @RequestParam String compartmentId,
                        @RequestParam String region) {

                return service.getVcns(
                                tenancyId,
                                compartmentId,
                                region);
        }

        // ==================================================
        // SUBNETS
        // ==================================================

        @GetMapping(TENANCY + "/catalog/subnets")
        public List<?> getSubnets(
                        @PathVariable String tenancyId,
                        @RequestParam String compartmentId,
                        @RequestParam String region,
                        @RequestParam(required = false) String vcnId) {

                return service.getSubnets(
                                tenancyId,
                                compartmentId,
                                region,
                                vcnId);
        }

        @PostMapping("/sync-all")
        @Operation(summary = "Synchronize all Oracle tenancies", description = """
                        Synchronizes compute instances across every
                        registered Oracle tenancy, subscribed region
                        and accessible compartment.
                        """)
        public OracleGlobalInstanceSyncResponse syncAllTenancies() {

                return service.syncAllTenancies();
        }
}