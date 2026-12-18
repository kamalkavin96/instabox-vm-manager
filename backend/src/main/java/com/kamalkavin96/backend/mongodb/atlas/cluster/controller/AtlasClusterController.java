package com.kamalkavin96.backend.mongodb.atlas.cluster.controller;

import com.kamalkavin96.backend.mongodb.atlas.cluster.dto.AtlasClusterResponse;
import com.kamalkavin96.backend.mongodb.atlas.cluster.dto.AtlasClusterSummaryResponse;

import com.kamalkavin96.backend.mongodb.atlas.cluster.service.AtlasClusterService;

import com.kamalkavin96.backend.mongodb.atlas.common.AtlasConstants;

import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasDeleteResponse;
import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasPageResponse;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasDeploymentType;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasResourceSyncResult;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping(AtlasConstants.API_BASE_PATH + "/clusters")
@Tag(

                name = "MongoDB Atlas Clusters",

                description = "Manage local MongoDB Atlas clusters and resource synchronization")
public class AtlasClusterController {

        private final AtlasClusterService clusterService;

        // ==================================================
        // LIST CLUSTERS
        // ==================================================

        @GetMapping
        @Operation(summary = "List Atlas clusters")
        public ResponseEntity<AtlasPageResponse<AtlasClusterResponse>> getClusters(

                        @RequestParam(required = false) UUID accountId,

                        @RequestParam(required = false) UUID organizationId,

                        @RequestParam(required = false) UUID projectId,

                        @RequestParam(required = false) String search,

                        @RequestParam(required = false) AtlasDeploymentType deploymentType,

                        @RequestParam(required = false) String providerName,

                        @RequestParam(required = false) String regionName,

                        @RequestParam(required = false) String instanceSize,

                        @RequestParam(required = false) String clusterType,

                        @RequestParam(required = false) String stateName,

                        @RequestParam(required = false) Boolean paused,

                        @RequestParam(required = false) Boolean backupEnabled,

                        @RequestParam(required = false) AtlasResourceStatus resourceStatus,

                        @RequestParam(required = false) AtlasSyncStatus syncStatus,

                        @RequestParam(defaultValue = "0") int page,

                        @RequestParam(defaultValue = "20") int size,

                        @RequestParam(defaultValue = "createdAt") String sortBy,

                        @RequestParam(defaultValue = "desc") String sortDirection) {

                return ResponseEntity.ok(

                                clusterService.getClusters(

                                                accountId,
                                                organizationId,
                                                projectId,

                                                search,

                                                deploymentType,

                                                providerName,
                                                regionName,
                                                instanceSize,
                                                clusterType,
                                                stateName,

                                                paused,
                                                backupEnabled,

                                                resourceStatus,
                                                syncStatus,

                                                page,
                                                size,

                                                sortBy,
                                                sortDirection));
        }

        // ==================================================
        // GLOBAL OR PARENT-SCOPED SUMMARY
        // ==================================================

        @GetMapping("/summary")
        @Operation(summary = "Get cluster statistics")
        public ResponseEntity<AtlasClusterSummaryResponse> getSummary(

                        @RequestParam(required = false) UUID accountId,

                        @RequestParam(required = false) UUID organizationId,

                        @RequestParam(required = false) UUID projectId) {

                return ResponseEntity.ok(

                                clusterService.getSummary(

                                                accountId,
                                                organizationId,
                                                projectId));
        }

        // ==================================================
        // CLUSTER DETAILS
        // ==================================================

        @GetMapping("/{id}")
        @Operation(summary = "Get Atlas cluster details")
        public ResponseEntity<AtlasClusterResponse> getCluster(

                        @PathVariable("id") UUID clusterId) {

                return ResponseEntity.ok(

                                clusterService.getCluster(clusterId));
        }

        // ==================================================
        // INDIVIDUAL CLUSTER SUMMARY
        // ==================================================

        @GetMapping("/{id}/summary")
        @Operation(summary = "Get individual cluster statistics")
        public ResponseEntity<AtlasClusterSummaryResponse> getClusterSummary(

                        @PathVariable("id") UUID clusterId) {

                return ResponseEntity.ok(

                                clusterService.getClusterSummary(clusterId));
        }

        // ==================================================
        // SYNCHRONIZE CLUSTER
        // ==================================================

        @PostMapping("/{id}/sync")
        @Operation(summary = "Synchronize Atlas cluster")
        public ResponseEntity<AtlasResourceSyncResult> syncCluster(

                        @PathVariable("id") UUID clusterId) {

                return ResponseEntity.ok(

                                clusterService.syncCluster(clusterId));
        }

        // ==================================================
        // SYNCHRONIZE ALL CLUSTERS
        // ==================================================

        @PostMapping("/sync")
        @Operation(

                        summary = "Synchronize Atlas clusters",

                        description = "Discover and synchronize clusters under locally known projects")
        public ResponseEntity<AtlasResourceSyncResult> syncAllClusters(

                        @RequestParam(required = false) UUID accountId,

                        @RequestParam(required = false) UUID organizationId,

                        @RequestParam(required = false) UUID projectId) {

                return ResponseEntity.ok(

                                clusterService.syncAllClusters(

                                                accountId,
                                                organizationId,
                                                projectId));
        }

        // ==================================================
        // DELETE LOCAL CLUSTER
        // ==================================================

        @DeleteMapping("/{id}")
        @Operation(

                        summary = "Delete local Atlas cluster",

                        description = "Delete the local cluster and saved connection profiles without deleting the remote Atlas cluster")
        public ResponseEntity<AtlasDeleteResponse> deleteCluster(

                        @PathVariable("id") UUID clusterId) {

                return ResponseEntity.ok(

                                clusterService.deleteCluster(clusterId));
        }
}