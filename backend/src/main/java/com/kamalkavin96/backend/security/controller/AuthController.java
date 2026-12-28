package com.kamalkavin96.backend.security.controller;

import com.kamalkavin96.backend.security.dto.ApiKeyDtos;
import com.kamalkavin96.backend.security.service.ApiKeyService;
import com.kamalkavin96.backend.security.service.AuditService;
import com.kamalkavin96.backend.security.model.ApiKeyScope;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final ApiKeyService keys;
    private final AuditService audit;
    public AuthController(ApiKeyService keys,AuditService audit) { this.keys=keys;this.audit=audit; }
    @GetMapping("/api-key-scopes")
    public ResponseEntity<List<ApiKeyDtos.ScopeOption>> scopes() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(java.util.Arrays.stream(ApiKeyScope.values())
                .map(s->new ApiKeyDtos.ScopeOption(s.id(),s.label(),s.privileged(),s.description())).toList());
    }
    @GetMapping("/audit")
    public ResponseEntity<AuditService.Page> audit(@RequestParam(defaultValue="0") int page,
            @RequestParam(defaultValue="50") int size) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(audit.list(page,size));
    }

    public record Profile(String email, String name, String role) {}

    @GetMapping("/session")
    public ResponseEntity<Profile> session(@AuthenticationPrincipal OidcUser user) {
        String name = user.getFullName();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(new Profile(user.getEmail(), name == null || name.isBlank() ? user.getEmail() : name, "ADMIN"));
    }

    @GetMapping("/api-keys")
    public ResponseEntity<List<ApiKeyDtos.Summary>> keys(@AuthenticationPrincipal OidcUser user) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(keys.list(user.getSubject()));
    }

    @PostMapping("/api-keys")
    public ResponseEntity<ApiKeyDtos.Created> create(@AuthenticationPrincipal OidcUser user,
                                                     @Valid @RequestBody ApiKeyDtos.Create request,HttpServletRequest http) {
        var created=keys.create(user.getSubject(),request);
        http.setAttribute(AuditService.TARGET,created.key().id());
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore()).body(created);
    }

    @DeleteMapping("/api-keys/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(@AuthenticationPrincipal OidcUser user, @PathVariable UUID id,HttpServletRequest http) {
        http.setAttribute(AuditService.TARGET,id);
        keys.revoke(user.getSubject(), id);
    }
}
