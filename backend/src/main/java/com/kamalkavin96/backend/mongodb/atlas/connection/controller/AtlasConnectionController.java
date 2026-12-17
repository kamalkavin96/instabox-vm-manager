package com.kamalkavin96.backend.mongodb.atlas.connection.controller;

import com.kamalkavin96.backend.mongodb.atlas.common.AtlasConstants;

import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasDeleteResponse;

import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasConnectionCreateRequest;
import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasConnectionUpdateRequest;
import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasConnectionResponse;
import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasConnectionTestResponse;
import com.kamalkavin96.backend.mongodb.atlas.connection.service.AtlasConnectionService;
import com.kamalkavin96.backend.mongodb.atlas.connection.service.AtlasConnectionTestService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping(AtlasConstants.API_BASE_PATH)
@Tag(

                name = "MongoDB Atlas Connections",

                description = "Manage encrypted MongoDB database connection profiles")
public class AtlasConnectionController {

        private final AtlasConnectionService connectionService;
        private final AtlasConnectionTestService connectionTestService;

        // ==================================================
        // LIST CONNECTIONS
        // ==================================================

        @GetMapping("/clusters/{clusterId}/connections")
        @Operation(summary = "List cluster connection profiles")
        public ResponseEntity<List<AtlasConnectionResponse>> getConnections(

                        @PathVariable UUID clusterId) {

                return ResponseEntity.ok(

                                connectionService.getConnections(
                                                clusterId));
        }

        // ==================================================
        // CREATE CONNECTION
        // ==================================================

        @PostMapping("/clusters/{clusterId}/connections")
        @Operation(summary = "Create a cluster connection profile")
        public ResponseEntity<AtlasConnectionResponse> createConnection(

                        @PathVariable UUID clusterId,

                        @Valid @RequestBody AtlasConnectionCreateRequest request) {

                return ResponseEntity

                                .status(HttpStatus.CREATED)

                                .body(

                                                connectionService.createConnection(

                                                                clusterId,

                                                                request));
        }

        // ==================================================
        // GET CONNECTION
        // ==================================================

        @GetMapping("/connections/{connectionId}")
        @Operation(summary = "Get connection profile details")
        public ResponseEntity<AtlasConnectionResponse> getConnection(

                        @PathVariable UUID connectionId) {

                return ResponseEntity.ok(

                                connectionService.getConnection(
                                                connectionId));
        }

        // ==================================================
        // UPDATE CONNECTION
        // ==================================================

        @PatchMapping("/connections/{connectionId}")
        @Operation(summary = "Update a connection profile")
        public ResponseEntity<AtlasConnectionResponse> updateConnection(

                        @PathVariable UUID connectionId,

                        @Valid @RequestBody AtlasConnectionUpdateRequest request) {

                return ResponseEntity.ok(

                                connectionService.updateConnection(

                                                connectionId,

                                                request));
        }

        // ==================================================
        // SET DEFAULT CONNECTION
        // ==================================================

        @PutMapping("/connections/{connectionId}/default")
        @Operation(summary = "Set default cluster connection")
        public ResponseEntity<AtlasConnectionResponse> setDefaultConnection(

                        @PathVariable UUID connectionId) {

                return ResponseEntity.ok(

                                connectionService.setDefaultConnection(
                                                connectionId));
        }

        // ==================================================
        // DELETE CONNECTION
        // ==================================================

        @DeleteMapping("/connections/{connectionId}")
        @Operation(summary = "Delete a local connection profile")
        public ResponseEntity<AtlasDeleteResponse> deleteConnection(

                        @PathVariable UUID connectionId) {

                return ResponseEntity.ok(

                                connectionService.deleteConnection(
                                                connectionId));
        }

        // ==================================================
        // TEST INDIVIDUAL CONNECTION
        // ==================================================

        @PostMapping("/connections/{connectionId}/test")
        @Operation(

                        summary = "Test MongoDB connection",

                        description = "Test a saved MongoDB connection profile and persist the result")
        public ResponseEntity<AtlasConnectionTestResponse> testConnection(

                        @PathVariable("connectionId") UUID connectionId) {

                return ResponseEntity.ok(

                                connectionTestService.testConnection(
                                                connectionId));
        }

        // ==================================================
        // TEST DEFAULT CLUSTER CONNECTION
        // ==================================================

        @PostMapping("/clusters/{clusterId}/connections/test")
        @Operation(

                        summary = "Test default cluster connection",

                        description = "Test the default MongoDB connection profile configured for a cluster")
        public ResponseEntity<AtlasConnectionTestResponse> testDefaultConnection(

                        @PathVariable("clusterId") UUID clusterId) {

                return ResponseEntity.ok(

                                connectionTestService.testDefaultConnection(
                                                clusterId));
        }
}