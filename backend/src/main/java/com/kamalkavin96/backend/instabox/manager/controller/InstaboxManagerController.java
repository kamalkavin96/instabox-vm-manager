package com.kamalkavin96.backend.instabox.manager.controller;

import com.kamalkavin96.backend.instabox.manager.dto.InstaboxManagerDtos.*;
import com.kamalkavin96.backend.instabox.manager.service.InstaboxManagerService;
import com.kamalkavin96.backend.jobs.service.ProviderJobEngine;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController @RequiredArgsConstructor
@RequestMapping("/api/v1/instabox/manager")
@Tag(name = "Instabox Manager", description = "Persistent VM suspend/resume automation")
public class InstaboxManagerController {
    private final InstaboxManagerService manager;
    private final ProviderJobEngine engine;

    @GetMapping @Operation(summary = "Read job status, policy and per-VM lifecycle tracking")
    public ResponseEntity<ManagerView> get() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(manager.get());
    }

    @PutMapping("/policy") @Operation(summary = "Enable or disable the job and change its durations")
    public ResponseEntity<Void> policy(@Valid @RequestBody PolicyRequest request) {
        manager.configure(request);
        engine.changed();
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/jobs/{jobKey}/configuration")
    @Operation(summary = "Configure a registered Instabox automation job using its validated configuration fields")
    public ResponseEntity<Void> configureJob(@PathVariable @Pattern(regexp = "[a-z0-9][a-z0-9-]{0,59}") String jobKey,
                                             @Valid @RequestBody JobConfigRequest request) {
        manager.configureJob(jobKey, request);
        engine.changed();
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/machines") @Operation(summary = "Enable or disable automation for selected VMs")
    public ResponseEntity<Void> machines(@Valid @RequestBody TargetsRequest request) {
        manager.setTargets(request);
        engine.changed();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/machines/{machineId}/reset-review")
    @Operation(summary = "Clear manual review after inspecting the VM; does not issue a lifecycle operation")
    public ResponseEntity<Void> reset(@PathVariable @Pattern(regexp = "m_[a-z2-7]{26}") String machineId) {
        manager.resetReview(machineId);
        engine.changed();
        return ResponseEntity.noContent().build();
    }
}
