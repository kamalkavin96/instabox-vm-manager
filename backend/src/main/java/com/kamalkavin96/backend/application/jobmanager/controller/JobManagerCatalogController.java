package com.kamalkavin96.backend.application.jobmanager.controller;

import com.kamalkavin96.backend.application.jobmanager.dto.JobManagerDtos.JobSummary;
import com.kamalkavin96.backend.application.jobmanager.service.JobManagerCatalogService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/v1/application/job-manager")
public class JobManagerCatalogController {
    private final JobManagerCatalogService catalog;

    public JobManagerCatalogController(JobManagerCatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/jobs")
    public ResponseEntity<List<JobSummary>> jobs(@AuthenticationPrincipal OidcUser user) {
        // Explicitly browser-owner-only, even if API-key scopes are extended later.
        if (user == null || user.getAuthorities().stream()
                .noneMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Administrator session required");
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(catalog.list());
    }
}
