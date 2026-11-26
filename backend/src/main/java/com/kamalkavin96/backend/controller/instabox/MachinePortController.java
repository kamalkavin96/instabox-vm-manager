package com.kamalkavin96.backend.controller.instabox;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.kamalkavin96.backend.client.instabox.InstaboxPortsApiClient;
import com.kamalkavin96.backend.dto.instabox.client.AddMachinePortRequest;
import com.kamalkavin96.backend.service.instabox.MachinePortService;

import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;


@RestController
@RequestMapping("/api/v1/machines/{machineId}/ports")
@RequiredArgsConstructor 
public class MachinePortController {

    private final MachinePortService machinePortService;


    @PostMapping()
    public ResponseEntity<JsonNode> addMachinePort(@PathVariable String machineId, @RequestBody AddMachinePortRequest addMachinePortRequest) {
        
        return  ResponseEntity.ok(machinePortService.addMachinePorts(machineId, addMachinePortRequest));
        
    }

    @DeleteMapping("/{port}")
    public ResponseEntity<JsonNode> removeMachinePort(@PathVariable String machineId, @PathVariable  Long port) {
        
        return  ResponseEntity.ok(machinePortService.removeMachinePorts(machineId, port));
        
    }
    
}
