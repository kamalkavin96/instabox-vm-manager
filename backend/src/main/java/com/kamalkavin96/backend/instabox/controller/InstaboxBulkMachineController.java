package com.kamalkavin96.backend.instabox.controller;

import com.kamalkavin96.backend.instabox.dto.response.machine.InstaboxMachineResponse;
import com.kamalkavin96.backend.instabox.services.bulk.InstaboxBulkAction;
import com.kamalkavin96.backend.instabox.services.bulk.InstaboxBulkMachineService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/instabox/machines/{machineId}")
@Tag(name = "Instabox Bulk Lifecycle", description = "Request-scoped lifecycle actions and explicit live state")
public class InstaboxBulkMachineController {
    private final InstaboxBulkMachineService bulk;
    public record Request(@NotNull InstaboxBulkAction action) {}

    @PostMapping("/bulk-action")
    @Operation(summary = "Execute one validated action in a bounded bulk batch")
    public ResponseEntity<InstaboxBulkMachineService.Result> execute(@PathVariable String machineId,
                                                                    @Valid @RequestBody Request request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(bulk.execute(machineId, request.action()));
    }

    @PostMapping("/refresh-state")
    @Operation(summary = "Read current provider state and refresh local machine inventory")
    public ResponseEntity<InstaboxMachineResponse> refresh(@PathVariable String machineId) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(bulk.refresh(machineId));
    }
}
