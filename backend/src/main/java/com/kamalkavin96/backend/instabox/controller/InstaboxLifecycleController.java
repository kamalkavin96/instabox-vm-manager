package com.kamalkavin96.backend.instabox.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.kamalkavin96.backend.instabox.dto.client.request.StartMachineRequest;
import com.kamalkavin96.backend.instabox.dto.client.request.StopMachineRequest;
import com.kamalkavin96.backend.instabox.services.InstaboxLifecycleService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/instabox/machines/{machineId}")
@Tag(
        name = "Instabox Lifecycle",
        description = "Manage Instabox machine lifecycle"
)
public class InstaboxLifecycleController {

    private final InstaboxLifecycleService lifecycleService;

    @PostMapping("/start")
    @Operation(summary = "Start machine")
    public ResponseEntity<JsonNode> startMachine(
            @PathVariable String machineId,
            @Valid @RequestBody(required = false)
            StartMachineRequest request) {

        return ResponseEntity.ok(
                lifecycleService.startMachine(
                        machineId,
                        request));
    }

    @PostMapping("/stop")
    @Operation(summary = "Stop machine")
    public ResponseEntity<JsonNode> stopMachine(
            @PathVariable String machineId,
            @Valid @RequestBody(required = false)
            StopMachineRequest request) {

        return ResponseEntity.ok(
                lifecycleService.stopMachine(
                        machineId,
                        request));
    }

    @PostMapping("/suspend")
    @Operation(summary = "Suspend machine")
    public ResponseEntity<JsonNode> suspendMachine(
            @PathVariable String machineId) {

        return ResponseEntity.ok(
                lifecycleService.suspendMachine(machineId));
    }

    @PostMapping("/resume")
    @Operation(summary = "Resume machine")
    public ResponseEntity<JsonNode> resumeMachine(
            @PathVariable String machineId) {

        return ResponseEntity.ok(
                lifecycleService.resumeMachine(machineId));
    }
}