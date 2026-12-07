package com.kamalkavin96.backend.oracle.controller;

import com.kamalkavin96.backend.oracle.dto.request.compartment.*;
import com.kamalkavin96.backend.oracle.dto.response.compartment.*;

import com.kamalkavin96.backend.oracle.services.OracleCompartmentService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/oracle/compartments")
@Tag(
    name = "Oracle Compartments",
    description = "Oracle Cloud compartment management"
)
public class OracleCompartmentController {

    private static final String TENANCY_PATH =
            "/tenancy/{tenancyId}";

    private static final String COMPARTMENT_PATH =
            TENANCY_PATH + "/{compartmentId}";

    private final OracleCompartmentService compartmentService;

    @GetMapping
    @Operation(summary = "Get all registered compartments")
    public List<OracleCompartmentResponse> getAllCompartments() {

        return compartmentService.getAllCompartments();
    }

    @GetMapping("/id/{id}")
    @Operation(summary = "Get compartment by local database ID")
    public OracleCompartmentResponse getCompartmentById(
            @PathVariable Long id) {

        return compartmentService.getCompartmentById(id);
    }

    @GetMapping(TENANCY_PATH)
    @Operation(summary = "Get compartments by tenancy")
    public List<OracleCompartmentResponse> getByTenancy(
            @PathVariable String tenancyId) {

        return compartmentService
                .getCompartmentsByTenancy(tenancyId);
    }

    @GetMapping(COMPARTMENT_PATH)
    @Operation(summary = "Get compartment by OCID")
    public OracleCompartmentResponse getCompartment(
            @PathVariable String tenancyId,
            @PathVariable String compartmentId) {

        return compartmentService.getCompartment(
                tenancyId,
                compartmentId
        );
    }

    @GetMapping(TENANCY_PATH + "/tree")
    @Operation(summary = "Get nested compartment hierarchy")
    public List<OracleCompartmentTreeResponse> getTree(
            @PathVariable String tenancyId) {

        return compartmentService.getCompartmentTree(
                tenancyId
        );
    }

    @GetMapping(COMPARTMENT_PATH + "/children")
    @Operation(summary = "Get direct child compartments")
    public List<OracleCompartmentResponse> getChildren(
            @PathVariable String tenancyId,
            @PathVariable String compartmentId) {

        return compartmentService.getChildren(
                tenancyId,
                compartmentId
        );
    }

    @GetMapping(TENANCY_PATH + "/status/{status}")
    @Operation(summary = "Get compartments by lifecycle status")
    public List<OracleCompartmentResponse> getByStatus(
            @PathVariable String tenancyId,
            @PathVariable String status) {

        return compartmentService.getByStatus(
                tenancyId,
                status
        );
    }

    @GetMapping(COMPARTMENT_PATH + "/details")
    @Operation(summary = "Get compartment metadata")
    public Map<String, Object> getDetails(
            @PathVariable String tenancyId,
            @PathVariable String compartmentId) {

        return compartmentService.getCompartmentDetails(
                tenancyId,
                compartmentId
        );
    }

    @PostMapping(TENANCY_PATH)
    @Operation(summary = "Create OCI compartment")
    public ResponseEntity<OracleCompartmentResponse> create(
            @PathVariable String tenancyId,
            @Valid @RequestBody OracleCompartmentCreateRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        compartmentService.createCompartment(
                                tenancyId,
                                request
                        )
                );
    }

    @PutMapping(COMPARTMENT_PATH)
    @Operation(summary = "Update OCI compartment")
    public OracleCompartmentResponse update(
            @PathVariable String tenancyId,
            @PathVariable String compartmentId,
            @Valid @RequestBody OracleCompartmentUpdateRequest request) {

        return compartmentService.updateCompartment(
                tenancyId,
                compartmentId,
                request
        );
    }

    @DeleteMapping(COMPARTMENT_PATH)
    @Operation(summary = "Request OCI compartment deletion")
    public ResponseEntity<Map<String, Object>> delete(
            @PathVariable String tenancyId,
            @PathVariable String compartmentId) {

        return ResponseEntity.accepted().body(
                compartmentService.deleteCompartment(
                        tenancyId,
                        compartmentId
                )
        );
    }

    @PostMapping(COMPARTMENT_PATH + "/move")
    @Operation(summary = "Move compartment to another parent")
    public ResponseEntity<Map<String, Object>> move(
            @PathVariable String tenancyId,
            @PathVariable String compartmentId,
            @Valid @RequestBody OracleCompartmentMoveRequest request) {

        return ResponseEntity.accepted().body(
                compartmentService.moveCompartment(
                        tenancyId,
                        compartmentId,
                        request
                )
        );
    }

    @PostMapping(TENANCY_PATH + "/sync")
    @Operation(summary = "Synchronize all tenancy compartments")
    public List<OracleCompartmentResponse> syncAll(
            @PathVariable String tenancyId) {

        return compartmentService.syncCompartments(
                tenancyId
        );
    }

    @PostMapping(COMPARTMENT_PATH + "/sync")
    @Operation(summary = "Synchronize individual compartment")
    public OracleCompartmentResponse syncOne(
            @PathVariable String tenancyId,
            @PathVariable String compartmentId) {

        return compartmentService.syncCompartment(
                tenancyId,
                compartmentId
        );
    }
}