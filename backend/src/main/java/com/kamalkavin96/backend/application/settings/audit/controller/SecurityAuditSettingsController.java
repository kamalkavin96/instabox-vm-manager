package com.kamalkavin96.backend.application.settings.audit.controller;

import com.kamalkavin96.backend.application.settings.audit.service.SecurityAuditSettingsService;
import com.kamalkavin96.backend.security.service.AuditService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/auth/audit")
public class SecurityAuditSettingsController {
    private final SecurityAuditSettingsService service;

    public SecurityAuditSettingsController(SecurityAuditSettingsService service) {
        this.service = service;
    }

    public record ClearResult(int deleted) {}

    // Existing browser SecurityFilterChain requires ROLE_ADMIN and CSRF.
    // The API-key chain denies every /api/v1/auth/** route.
    @PostMapping("/clear")
    public ResponseEntity<ClearResult> clear(@AuthenticationPrincipal OidcUser user,
                                             HttpServletRequest request) {
        if (user == null || user.getSubject() == null || user.getSubject().isBlank()
                || user.getAuthorities().stream().noneMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Administrator session required");
        }
        // The existing request audit filter records the operation and finalizes it.
        // Its STARTED record is deliberately excluded from the deletion.
        request.setAttribute(AuditService.EVENT, "AUDIT_CLEAR");
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(new ClearResult(service.clearForOwner(user.getSubject())));
    }
}
