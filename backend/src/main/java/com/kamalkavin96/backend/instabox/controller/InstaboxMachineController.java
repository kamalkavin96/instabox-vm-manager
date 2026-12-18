package com.kamalkavin96.backend.instabox.controller;

import com.kamalkavin96.backend.instabox.dto.request.machine.InstaboxMachineRenameRequest;
import com.kamalkavin96.backend.instabox.dto.request.machine.InstaboxMachineRequest;
import com.kamalkavin96.backend.instabox.dto.response.machine.InstaboxMachineResponse;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.services.InstaboxMachineService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import tools.jackson.databind.JsonNode;

import java.util.List;

@RestController
@RequestMapping("/api/v1/instabox/machines")
@RequiredArgsConstructor
public class InstaboxMachineController {
    private final InstaboxMachineService service;

    // @PostMapping
    // public ResponseEntity<InstaboxMachineEntity> createMachine(
    // @Valid @RequestBody InstaboxMachineRequest request) {
    // return ResponseEntity
    // .status(HttpStatus.CREATED)
    // .body(service.createMachine(request));
    // }
    @GetMapping
    public ResponseEntity<List<InstaboxMachineResponse>> getAllMachines() {
        return ResponseEntity.ok(service.getAllMachines());
    }

    @GetMapping("/{organizationId}/orginization")
    public ResponseEntity<List<InstaboxMachineResponse>> getMachineByOrginizationId(
            @PathVariable
            String organizationId
    ) {
        return ResponseEntity.ok(service.getMachineByOrginizationId(organizationId));
    }

    @GetMapping("/{machineId}")
    public ResponseEntity<InstaboxMachineResponse> getMachineByMachineId(
            @PathVariable
            String machineId
    ) {
        return ResponseEntity.ok(service.getMachineByMachineId(machineId));
    }

    @DeleteMapping("/{machineId}")
    public ResponseEntity<Void> deleteMachineById(
            @PathVariable
            String machineId
    ) {
        service.deleteMachineById(machineId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{machineId}/sync-all")
    public ResponseEntity<List<InstaboxMachineResponse>> syncAllByMachineId(
            @PathVariable
            String machineId
    ) {
        return ResponseEntity.ok(service.syncAllByMachineId(machineId));
    }

    // ###################################################
    // Rename Machine
    // ###################################################
    @PatchMapping("/{machineId}/rename")
    public ResponseEntity<JsonNode> renameMachine(
            @PathVariable
            String machineId,
            @Valid
            @RequestBody
            InstaboxMachineRenameRequest request
    ) {
        return ResponseEntity.ok(service.renameMachine(machineId, request));
    }
}
