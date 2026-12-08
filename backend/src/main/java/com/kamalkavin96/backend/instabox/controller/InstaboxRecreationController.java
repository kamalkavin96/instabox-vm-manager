package com.kamalkavin96.backend.instabox.controller;

import java.security.Principal;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.dto.request.machine.InstaboxMachineRecreationRequest;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationJobService;

import com.kamalkavin96.backend.jobengine.dto.response.JobSubmissionResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/instabox/machines")
@ConditionalOnProperty(
        prefix = "job-engine",
        name = "enabled",
        havingValue = "true")
public class InstaboxRecreationController {

    private final InstaboxRecreationJobService recreationJobService;

    @PostMapping("/{internalMachineId}/recreate")
    public ResponseEntity<JobSubmissionResponse> recreateMachine(

            @PathVariable Long internalMachineId,

            @RequestHeader("Idempotency-Key")
            String idempotencyKey,

            @Valid
            @RequestBody
            InstaboxMachineRecreationRequest request,

            Principal principal) {

        if (principal == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication is required");
        }

        JobSubmissionResponse response =
                recreationJobService.submit(
                        internalMachineId,
                        request,
                        idempotencyKey,
                        principal.getName());

        return ResponseEntity
                .accepted()
                .body(response);
    }
}