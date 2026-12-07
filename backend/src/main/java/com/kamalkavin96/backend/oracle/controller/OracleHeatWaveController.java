package com.kamalkavin96.backend.oracle.controller;

import com.kamalkavin96.backend.oracle.dto.request.heatwave.*;
import com.kamalkavin96.backend.oracle.dto.response.heatwave.*;

import com.kamalkavin96.backend.oracle.services.OracleHeatWaveService;

import com.oracle.bmc.mysql.model.HeatWaveCluster;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.validation.annotation.Validated;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;
import java.util.Map;

@RestController
@Validated
@RequiredArgsConstructor
@RequestMapping("/api/v1/oracle/heatwave")
@Tag(name = "Oracle MySQL HeatWave")
public class OracleHeatWaveController {

        private static final String TENANCY = "/tenancy/{tenancyId}";

        private static final String DB_SYSTEM = TENANCY + "/{dbSystemId}";

        private final OracleHeatWaveService service;

        @GetMapping
        @Operation(summary = "Get all local MySQL DB systems")
        public List<OracleHeatWaveResponse> getAll() {

                return service.getAll();
        }

        @GetMapping("/id/{id}")
        public OracleHeatWaveResponse getById(
                        @PathVariable Long id) {

                return service.getById(id);
        }

        @GetMapping(TENANCY)
        public List<OracleHeatWaveResponse> getByTenancy(
                        @PathVariable String tenancyId) {

                return service.getByTenancy(tenancyId);
        }

        @GetMapping(TENANCY + "/compartment/{compartmentId}")
        public List<OracleHeatWaveResponse> getByCompartment(
                        @PathVariable String tenancyId,
                        @PathVariable String compartmentId) {

                return service.getByCompartment(
                                tenancyId,
                                compartmentId);
        }

        @GetMapping(TENANCY + "/region/{region}")
        public List<OracleHeatWaveResponse> getByRegion(
                        @PathVariable String tenancyId,
                        @PathVariable String region) {

                return service.getByRegion(
                                tenancyId,
                                region);
        }

        @GetMapping(DB_SYSTEM)
        public OracleHeatWaveResponse getDbSystem(
                        @PathVariable String tenancyId,
                        @PathVariable String dbSystemId) {

                return service.getDbSystem(
                                tenancyId,
                                dbSystemId);
        }

        @GetMapping(DB_SYSTEM + "/details")
        public Map<String, Object> getDetails(
                        @PathVariable String tenancyId,
                        @PathVariable String dbSystemId) {

                return service.getDetails(
                                tenancyId,
                                dbSystemId);
        }

        @PostMapping("/sync-all")
        @Operation(summary = "Sync all registered Oracle tenancies")
        public OracleHeatWaveSyncResponse syncAll() {

                return service.syncAllTenancies();
        }

        @PostMapping(TENANCY + "/sync-all")
        public OracleHeatWaveSyncResponse syncTenancy(
                        @PathVariable String tenancyId) {

                return service.syncTenancy(tenancyId);
        }

        @PostMapping(TENANCY + "/sync")
        public OracleHeatWaveSyncResponse syncScope(
                        @PathVariable String tenancyId,
                        @RequestParam String compartmentId,
                        @RequestParam String region) {

                return service.syncScope(
                                tenancyId,
                                compartmentId,
                                region);
        }

        @PostMapping(DB_SYSTEM + "/sync")
        public OracleHeatWaveResponse syncDbSystem(
                        @PathVariable String tenancyId,
                        @PathVariable String dbSystemId) {

                return service.syncDbSystem(
                                tenancyId,
                                dbSystemId);
        }

        @PostMapping(TENANCY)
        public ResponseEntity<OracleHeatWaveOperationResponse> create(
                        @PathVariable String tenancyId,
                        @RequestHeader("Idempotency-Key") String retryToken,
                        @Valid @RequestBody OracleHeatWaveCreateRequest request) {

                return ResponseEntity.accepted().body(

                                service.create(
                                                tenancyId,
                                                request,
                                                retryToken));
        }

        @PutMapping(DB_SYSTEM)
        public ResponseEntity<OracleHeatWaveOperationResponse> update(
                        @PathVariable String tenancyId,
                        @PathVariable String dbSystemId,
                        @Valid @RequestBody OracleHeatWaveUpdateRequest request) {

                return ResponseEntity.accepted().body(

                                service.update(
                                                tenancyId,
                                                dbSystemId,
                                                request));
        }

        @PostMapping(DB_SYSTEM + "/actions/{action}")
        public ResponseEntity<OracleHeatWaveOperationResponse> executeAction(
                        @PathVariable String tenancyId,
                        @PathVariable String dbSystemId,
                        @PathVariable String action) {

                return ResponseEntity.accepted().body(

                                service.executeAction(
                                                tenancyId,
                                                dbSystemId,
                                                action));
        }

        @DeleteMapping(DB_SYSTEM)
        public ResponseEntity<OracleHeatWaveOperationResponse> delete(
                        @PathVariable String tenancyId,
                        @PathVariable String dbSystemId) {

                return ResponseEntity.accepted().body(

                                service.delete(
                                                tenancyId,
                                                dbSystemId));
        }

        @GetMapping(DB_SYSTEM + "/cluster")
        @Operation(summary = "Get HeatWave cluster details")
        public OracleHeatWaveClusterResponse getCluster(
                        @PathVariable String tenancyId,
                        @PathVariable String dbSystemId) {

                return service.getCluster(
                                tenancyId,
                                dbSystemId);
        }

        @PostMapping(DB_SYSTEM + "/cluster")
        public ResponseEntity<OracleHeatWaveOperationResponse> addCluster(
                        @PathVariable String tenancyId,
                        @PathVariable String dbSystemId,
                        @Valid @RequestBody OracleHeatWaveClusterRequest request) {

                return ResponseEntity.accepted().body(

                                service.addCluster(
                                                tenancyId,
                                                dbSystemId,
                                                request));
        }

        @PutMapping(DB_SYSTEM + "/cluster")
        public ResponseEntity<OracleHeatWaveOperationResponse> resizeCluster(
                        @PathVariable String tenancyId,
                        @PathVariable String dbSystemId,
                        @RequestParam @Positive Integer clusterSize) {

                return ResponseEntity.accepted().body(

                                service.resizeCluster(
                                                tenancyId,
                                                dbSystemId,
                                                clusterSize));
        }

        @DeleteMapping(DB_SYSTEM + "/cluster")
        public ResponseEntity<OracleHeatWaveOperationResponse> deleteCluster(
                        @PathVariable String tenancyId,
                        @PathVariable String dbSystemId) {

                return ResponseEntity.accepted().body(

                                service.deleteCluster(
                                                tenancyId,
                                                dbSystemId));
        }
}