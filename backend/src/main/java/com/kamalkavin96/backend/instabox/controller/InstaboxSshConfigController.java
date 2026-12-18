package com.kamalkavin96.backend.instabox.controller;

import com.kamalkavin96.backend.instabox.dto.request.ssh.InstaBoxSshConnectionRequest;
import com.kamalkavin96.backend.instabox.dto.response.ssh.InstaBoxSshConnectionResponse;
import com.kamalkavin96.backend.instabox.services.InstaBoxSshConfigService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/machines/{machineId}/instabox/ssh")
@RequiredArgsConstructor
public class InstaboxSshConfigController {
    private final InstaBoxSshConfigService instaBoxSshConfigService;

    @GetMapping
    public ResponseEntity<InstaBoxSshConnectionResponse> getByMachineId(
            @PathVariable
            String machineId
    ) {
        return ResponseEntity.ok(instaBoxSshConfigService.getByMachineId(machineId));
    }

    @PutMapping
    public ResponseEntity<InstaBoxSshConnectionResponse> update(
            @PathVariable
            String machineId,
            @RequestBody
            InstaBoxSshConnectionRequest request
    ) {
        return ResponseEntity.ok(instaBoxSshConfigService.upsertByMachineId(machineId, request));
    }

    @PostMapping
    public ResponseEntity<InstaBoxSshConnectionResponse> create(
            @PathVariable
            String machineId
    ) {
        return ResponseEntity.ok(instaBoxSshConfigService.createManagedSshConfig(machineId));
    }

    @DeleteMapping
    public ResponseEntity<Void> delete(
            @PathVariable
            String machineId
    ) {
        instaBoxSshConfigService.deleteManagedSshConfig(machineId);
        return ResponseEntity.noContent().build();
    }
}
