package com.kamalkavin96.backend.instabox.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.kamalkavin96.backend.instabox.dto.request.sftp.InstaBoxSftpConnectionRequest;
import com.kamalkavin96.backend.instabox.dto.response.sftp.InstaBoxSftpConnectionResponse;
import com.kamalkavin96.backend.instabox.services.InstaBoxSftpConfigService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/machines/{machineId}/instabox/sftp")
@RequiredArgsConstructor 
public class InstaboxSftpConfigController {

    private final InstaBoxSftpConfigService instaBoxSftpConfigService;


    @GetMapping
    public ResponseEntity<InstaBoxSftpConnectionResponse> get(@PathVariable String machineId) {
        return ResponseEntity.ok(instaBoxSftpConfigService.getByMachineId(machineId));
    }

    @PostMapping
    @PutMapping
    public ResponseEntity<InstaBoxSftpConnectionResponse> update(
            @PathVariable String machineId,
            @RequestBody InstaBoxSftpConnectionRequest request
    ) {
        return ResponseEntity.ok(instaBoxSftpConfigService.upsertByMachineId(machineId, request));
    }

}
