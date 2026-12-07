package com.kamalkavin96.backend.cloudflare.controller;

import com.kamalkavin96.backend.cloudflare.dto.request.mesh.*;
import com.kamalkavin96.backend.cloudflare.dto.response.mesh.*;
import com.kamalkavin96.backend.cloudflare.services.CloudflareMeshService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/cloudflare/mesh")
public class CloudflareMeshController {

    private static final String ACCOUNT_PATH =
            "/account/{accountId}";

    private static final String NODE_PATH =
            ACCOUNT_PATH + "/{nodeId}";

    private final CloudflareMeshService meshService;

    @GetMapping
    public List<CloudflareMeshResponse> getAllNodes() {

        return meshService.getAllNodes();
    }

    @GetMapping("/id/{id}")
    public CloudflareMeshResponse getNodeById(
            @PathVariable Long id
    ) {

        return meshService.getNodeById(id);
    }

    @GetMapping(ACCOUNT_PATH)
    public List<CloudflareMeshResponse> getNodesByAccount(
            @PathVariable String accountId
    ) {

        return meshService.getNodesByAccount(accountId);
    }

    @GetMapping(NODE_PATH)
    public CloudflareMeshResponse getNode(

            @PathVariable String accountId,

            @PathVariable String nodeId

    ) {

        return meshService.getNode(accountId, nodeId);
    }

    @GetMapping(ACCOUNT_PATH + "/status/{status}")
    public List<CloudflareMeshResponse> getNodesByStatus(

            @PathVariable String accountId,

            @PathVariable String status

    ) {

        return meshService.getNodesByStatus(
                accountId,
                status
        );
    }

    @PostMapping(ACCOUNT_PATH)
    @ResponseStatus(HttpStatus.CREATED)
    public CloudflareMeshResponse createNode(

            @PathVariable String accountId,

            @Valid @RequestBody
            CloudflareMeshCreateRequest request

    ) {

        return meshService.createNode(
                accountId,
                request
        );
    }

    @PatchMapping(NODE_PATH)
    public CloudflareMeshResponse updateNode(

            @PathVariable String accountId,

            @PathVariable String nodeId,

            @Valid @RequestBody
            CloudflareMeshUpdateRequest request

    ) {

        return meshService.updateNode(
                accountId,
                nodeId,
                request
        );
    }

    @DeleteMapping(NODE_PATH)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteNode(

            @PathVariable String accountId,

            @PathVariable String nodeId

    ) {

        meshService.deleteNode(accountId, nodeId);
    }

    @PostMapping(ACCOUNT_PATH + "/sync")
    public List<CloudflareMeshResponse> syncNodes(

            @PathVariable String accountId,

            @RequestParam(defaultValue = "false")
            boolean removeMissing

    ) {

        return meshService.syncNodes(
                accountId,
                removeMissing
        );
    }

    @PostMapping(NODE_PATH + "/sync")
    public CloudflareMeshResponse syncNode(

            @PathVariable String accountId,

            @PathVariable String nodeId

    ) {

        return meshService.syncNode(accountId, nodeId);
    }

    @GetMapping(NODE_PATH + "/details")
    public Map<String, Object> getNodeDetails(

            @PathVariable String accountId,

            @PathVariable String nodeId

    ) {

        return meshService.getNodeDetails(
                accountId,
                nodeId
        );
    }

    @GetMapping(NODE_PATH + "/token")
    public ResponseEntity<CloudflareMeshTokenResponse> getToken(

            @PathVariable String accountId,

            @PathVariable String nodeId

    ) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        meshService.getNodeToken(
                                accountId,
                                nodeId
                        )
                );
    }

    @GetMapping(NODE_PATH + "/connections")
    public JsonNode getConnections(

            @PathVariable String accountId,

            @PathVariable String nodeId

    ) {

        return meshService.getConnections(
                accountId,
                nodeId
        );
    }

    @GetMapping(NODE_PATH + "/connectors/{connectorId}")
    public JsonNode getConnector(

            @PathVariable String accountId,

            @PathVariable String nodeId,

            @PathVariable String connectorId

    ) {

        return meshService.getConnector(
                accountId,
                nodeId,
                connectorId
        );
    }

    @GetMapping(NODE_PATH + "/configurations")
    public JsonNode getConfiguration(

            @PathVariable String accountId,

            @PathVariable String nodeId

    ) {

        return meshService.getConfiguration(
                accountId,
                nodeId
        );
    }

    @PutMapping(NODE_PATH + "/configurations")
    public JsonNode updateConfiguration(

            @PathVariable String accountId,

            @PathVariable String nodeId,

            @RequestBody Map<String, Object> configuration

    ) {

        return meshService.updateConfiguration(
                accountId,
                nodeId,
                configuration
        );
    }

    @PutMapping(NODE_PATH + "/failover")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void failover(

            @PathVariable String accountId,

            @PathVariable String nodeId,

            @RequestBody Map<String, Object> request

    ) {

        meshService.failover(
                accountId,
                nodeId,
                request
        );
    }
}