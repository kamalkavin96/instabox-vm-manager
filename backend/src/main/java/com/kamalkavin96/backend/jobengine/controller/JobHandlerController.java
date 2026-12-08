package com.kamalkavin96.backend.jobengine.controller;

import com.kamalkavin96.backend.jobengine.dto.response.JobHandlerResponse;
import com.kamalkavin96.backend.jobengine.mapper.JobHandlerMapper;
import com.kamalkavin96.backend.jobengine.registry.JobHandlerRegistry;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collection;
import java.util.List;

@RestController
@RequestMapping("/api/v1/jobs/handlers")
@RequiredArgsConstructor
public class JobHandlerController {

    private final JobHandlerRegistry registry;

    private final JobHandlerMapper mapper;

    @GetMapping
    public ResponseEntity<List<JobHandlerResponse>> getAllHandlers() {

        return ResponseEntity.ok(

                registry.getAllDefinitions()

                        .stream()

                        .map(mapper::toResponse)

                        .toList());
    }

    @GetMapping("/providers")
    public ResponseEntity<Collection<String>> getProviders() {

        return ResponseEntity.ok(
                registry.getProviders());
    }

    @GetMapping("/provider/{provider}")
    public ResponseEntity<List<JobHandlerResponse>> getHandlersByProvider(
            @PathVariable String provider) {

        return ResponseEntity.ok(

                registry.getDefinitionsByProvider(provider)

                        .stream()

                        .map(mapper::toResponse)

                        .toList());
    }

    @GetMapping("/{jobType}")
    public ResponseEntity<JobHandlerResponse> getLatestHandler(
            @PathVariable String jobType) {

        return ResponseEntity.ok(

                mapper.toResponse(
                        registry.getLatestDefinition(jobType)));
    }

    @GetMapping("/{jobType}/versions/{version}")
    public ResponseEntity<JobHandlerResponse> getHandlerVersion(
            @PathVariable String jobType,
            @PathVariable int version) {

        return ResponseEntity.ok(

                mapper.toResponse(
                        registry.getDefinition(
                                jobType,
                                version)));
    }
}