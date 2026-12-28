package com.kamalkavin96.backend.application.controller;

import com.kamalkavin96.backend.application.api.JobSchedulerHeartbeatResponse;
import com.kamalkavin96.backend.application.service.ApplicationHeartbeatService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/application/heartbeat")
public class ApplicationHeartbeatController {
    private final ApplicationHeartbeatService service;

    public ApplicationHeartbeatController(ApplicationHeartbeatService service) {
        this.service = service;
    }

    @GetMapping("/job-scheduler")
    public ResponseEntity<JobSchedulerHeartbeatResponse> jobScheduler() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(service.getJobSchedulerHeartbeat());
    }
}
