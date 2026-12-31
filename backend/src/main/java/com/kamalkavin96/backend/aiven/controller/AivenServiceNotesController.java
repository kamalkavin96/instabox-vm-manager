package com.kamalkavin96.backend.aiven.controller;

import com.kamalkavin96.backend.aiven.dto.request.AivenServiceNotesRequest;
import com.kamalkavin96.backend.aiven.dto.response.AivenServiceNotesResponse;
import com.kamalkavin96.backend.aiven.service.AivenServiceNotesService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/aiven/services")
@RequiredArgsConstructor
@Tag(name = "Aiven Service Management")
public class AivenServiceNotesController {

    private final AivenServiceNotesService notesService;

    @PutMapping("/{id}/notes")
    @Operation(summary = "Save local service notes",
            description = "Update Infrastructure Manager notes only. No Aiven provider request is made.")
    public ResponseEntity<AivenServiceNotesResponse> updateNotes(
            @PathVariable UUID id,
            @Valid @RequestBody AivenServiceNotesRequest request) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(notesService.updateNotes(id, request.notes()));
    }
}
