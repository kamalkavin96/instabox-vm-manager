package com.kamalkavin96.backend.controller.instabox;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.kamalkavin96.backend.client.instabox.InstaboxPortsApiClient;
import com.kamalkavin96.backend.dto.instabox.MachinesPortsDto;
import com.kamalkavin96.backend.dto.instabox.client.AddMachinePortRequest;
import com.kamalkavin96.backend.entity.instabox.MachinePorts;
import com.kamalkavin96.backend.messaging.EventPublisher;
import com.kamalkavin96.backend.service.instabox.MachinePortService;

import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.GetMapping;

@RestController
@RequestMapping("/api/v1/machines")
@RequiredArgsConstructor
public class MachinePortController {

    private final MachinePortService machinePortService;
    private final EventPublisher eventPublisher;

    @PostMapping("/{machineId}/ports")
    public ResponseEntity<JsonNode> addMachinePort(@PathVariable String machineId,
            @RequestBody AddMachinePortRequest addMachinePortRequest) {

        return ResponseEntity.ok(machinePortService.addMachinePorts(machineId, addMachinePortRequest));

    }

    @PutMapping("/{machineId}/ports")
    public ResponseEntity<JsonNode> renameMachinePort(@PathVariable String machineId,
            @RequestBody AddMachinePortRequest addMachinePortRequest) {

        JsonNode result = machinePortService.addMachinePorts(machineId, addMachinePortRequest);

        eventPublisher.publish(
                "instabox.events",
                machineId,
                "PORT_RENAMED",
                Map.of(
                        "machineId", machineId,
                        "portNumber", addMachinePortRequest.getPort(),
                        "name", addMachinePortRequest.getName(),
                        "rotateToken", addMachinePortRequest.getRotateToken(),
                        "status", "created"),
                Map.of("source", "InstaBoxPortController"));

        return ResponseEntity.ok(result);

    }

    @DeleteMapping("/{machineId}/ports/{port}")
    public ResponseEntity<JsonNode> removeMachinePort(@PathVariable String machineId, @PathVariable Long port) {

        return ResponseEntity.ok(machinePortService.removeMachinePorts(machineId, port));

    }

    @GetMapping("ports")
    public ResponseEntity<List<MachinesPortsDto>> getAllPorts() {
        return ResponseEntity.ok(machinePortService.getAllmachinePorts());
    }

}
