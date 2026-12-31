package com.kamalkavin96.backend.instabox.controller;

import com.kamalkavin96.backend.instabox.dto.request.machine.InstaboxMachineNoteRequest;
import com.kamalkavin96.backend.instabox.dto.response.machine.InstaboxMachineNoteResponse;
import com.kamalkavin96.backend.instabox.services.InstaboxMachineNoteService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/instabox")
@RequiredArgsConstructor
public class InstaboxMachineNoteController {
    private final InstaboxMachineNoteService service;

    @GetMapping("/machine-notes/summary")
    public ResponseEntity<List<String>> summary() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.summary());
    }

    @GetMapping("/machines/{machineId}/notes")
    public ResponseEntity<InstaboxMachineNoteResponse> get(@PathVariable("machineId") String machineId) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.get(machineId));
    }

    @PutMapping("/machines/{machineId}/notes")
    public ResponseEntity<InstaboxMachineNoteResponse> save(@PathVariable("machineId") String machineId,
                                                            @RequestBody InstaboxMachineNoteRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.save(machineId, request));
    }
}
