package com.kamalkavin96.backend.instabox.controller;

import com.kamalkavin96.backend.instabox.dto.client.request.AddMachinePortRequest;
import com.kamalkavin96.backend.instabox.dto.response.port.InstaboxPortsResponseDto;
import com.kamalkavin96.backend.instabox.entity.InstaboxPortsEntity;
import com.kamalkavin96.backend.instabox.services.InstaboxPortService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/machines")
@RequiredArgsConstructor
public class InstaboxPortController {
    private final InstaboxPortService instaboxPortService;

    @GetMapping("ports")
    public ResponseEntity<List<InstaboxPortsResponseDto>> getAllPorts() {
        return ResponseEntity.ok(instaboxPortService.getAllmachinePorts());
    }

    @PostMapping("/{machineId}/ports")
    public ResponseEntity<InstaboxPortsEntity> addMachinePort(
            @PathVariable String machineId,
            @RequestBody AddMachinePortRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(instaboxPortService.addMachinePort(machineId, request));
    }

    @PutMapping("/{machineId}/ports")
    public ResponseEntity<InstaboxPortsEntity> renameMachinePort(
            @PathVariable
            String machineId,
            @RequestBody
            AddMachinePortRequest addMachinePortRequest
    ) {
        return ResponseEntity.ok(instaboxPortService.renameMachinePort(machineId, addMachinePortRequest));
    }

    @DeleteMapping("/{machineId}/ports/{portId}")
    public ResponseEntity<Void> deletePort(
            @PathVariable
            String machineId,
            @PathVariable
            String portId
    ) {
        instaboxPortService.deletePort(machineId, portId);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handlePortError(ResponseStatusException exception) {
        String reason = exception.getReason();
        return ResponseEntity.status(exception.getStatusCode())
                .body(Map.of("message", reason == null ? "Port operation failed" : reason));
    }
}
